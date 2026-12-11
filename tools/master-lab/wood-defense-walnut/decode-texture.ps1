param([Parameter(Mandatory)][string]$InputPath,[Parameter(Mandatory)][string]$OutputPath)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$image = [System.Drawing.Image]::FromFile($InputPath)
$bitmap = [System.Drawing.Bitmap]::new($image.Width,$image.Height,[System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.DrawImageUnscaled($image,0,0)
$graphics.Dispose()
$image.Dispose()
$rectangle = [System.Drawing.Rectangle]::new(0,0,$bitmap.Width,$bitmap.Height)
$locked = $bitmap.LockBits($rectangle,[System.Drawing.Imaging.ImageLockMode]::ReadOnly,[System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
try {
  $bytes = [byte[]]::new($bitmap.Width*$bitmap.Height*4)
  for ($row=0; $row -lt $bitmap.Height; $row++) {
    [System.Runtime.InteropServices.Marshal]::Copy([IntPtr]::Add($locked.Scan0,$row*$locked.Stride),$bytes,$row*$bitmap.Width*4,$bitmap.Width*4)
  }
  [System.IO.File]::WriteAllBytes($OutputPath,$bytes)
  @{width=$bitmap.Width;height=$bitmap.Height;channels='BGRA'} | ConvertTo-Json -Compress
} finally {
  $bitmap.UnlockBits($locked)
  $bitmap.Dispose()
}
