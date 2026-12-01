"""Build conservative lighting-response maps from the approved artwork.

Run with Blender --background --python tools/arena/derive_stone_response.py.
This does NOT recover measured stone height or modify any color image.
No synthetic grain, cracks, displacement, or baked ambient occlusion is added.
"""
import hashlib
import json
from pathlib import Path

import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'public/models/arena/original/stone_top'
DESTINATION = ROOT / 'public/models/arena/stone-response'
DESTINATION.mkdir(parents=True, exist_ok=True)


def blur(values, sigma):
    """Reflected Gaussian filtering avoids wrap-around at the image boundary."""
    pad = 48
    extended = np.pad(values, pad, mode='reflect')
    fy = np.fft.fftfreq(extended.shape[0])[:, None]
    fx = np.fft.rfftfreq(extended.shape[1])[None, :]
    kernel = np.exp(-2 * np.pi**2 * sigma**2 * (fx**2 + fy**2))
    filtered = np.fft.irfft2(np.fft.rfft2(extended) * kernel, s=extended.shape)
    return filtered[pad:-pad, pad:-pad]


def save_data(name, rgb):
    height, width = rgb.shape[:2]
    image = bpy.data.images.new(name, width=width, height=height, alpha=False)
    image.colorspace_settings.name = 'Non-Color'
    rgba = np.concatenate((rgb, np.ones((height, width, 1))), axis=2)
    image.pixels.foreach_set(rgba.astype(np.float32).ravel())
    image.filepath_raw = str(DESTINATION / name)
    image.file_format = 'PNG'
    image.save()
    bpy.data.images.remove(image)


sources = []
for path in sorted(SOURCE.glob('*_color.png')):
    source_hash = hashlib.sha256(path.read_bytes()).hexdigest()
    image = bpy.data.images.load(str(path), check_existing=False)
    # Work on encoded artwork values; save only separate non-color data maps.
    image.colorspace_settings.name = 'Non-Color'
    width, height = image.size
    pixels = np.empty(width * height * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    rgb = pixels.reshape(height, width, 4)[..., :3]
    luminance = rgb @ np.array([0.2126, 0.7152, 0.0722])
    # Remove broad stains/illumination and suppress resampling noise. Contrast
    # compression limits deep cracks; the result is shallow surface response.
    detail = blur(luminance, 1.25) - blur(luminance, 10)
    relief = 0.003 * np.tanh(detail / 0.065)
    # One full UV spans topRadius / STONE_UV_RADIUS world units at R=1.
    sample_spacing = (0.976 / (236 / 512)) / width
    dy, dx = np.gradient(relief, sample_spacing)
    slope = np.sqrt(dx * dx + dy * dy)
    limit = np.minimum(1, 0.22 / np.maximum(slope, 1e-8))
    # Blender pixel rows increase with V: tangent-space OpenGL +Y convention.
    normals = np.stack((-dx * limit, -dy * limit, np.ones_like(dx)), axis=2)
    normals /= np.linalg.norm(normals, axis=2, keepdims=True)
    save_data(path.name.replace('_color', '_normal'), normals * 0.5 + 0.5)
    # Matte, gently varied response: dust/pits slightly rougher than worn highs.
    roughness = np.clip(0.86 - 0.055 * np.tanh(blur(detail, 1.8) / 0.06), 0.80, 0.92)
    save_data(path.name.replace('_color', '_roughness'), np.repeat(roughness[..., None], 3, axis=2))
    assert hashlib.sha256(path.read_bytes()).hexdigest() == source_hash
    sources.append({'file': path.name, 'sha256': source_hash})
    bpy.data.images.remove(image)

manifest = {
    'purpose': 'Subtle, artwork-aligned normal and matte roughness response for approved stone tops',
    'method': 'Band-limited source luminance, compressed contrast, bounded slope; no synthetic detail',
    'limitation': 'Inferred shading aid, not measured PBR or recovered physical height; baked source lighting remains',
    'generator': 'tools/arena/derive_stone_response.py (Blender Python + bundled NumPy)',
    'normalConvention': 'Tangent space, OpenGL +Y, linear data; same UVs and 60-degree rotation as original color',
    'resolution': [512, 512],
    'roughnessRange': [0.80, 0.92],
    'maximumNormalSlope': 0.22,
    'displacement': False,
    'originalColorFilesUnmodified': sources,
}
(DESTINATION / 'material.json').write_text(json.dumps(manifest, indent=2) + '\n')
print('Wrote normal and roughness maps for', len(sources), 'unchanged approved color textures.')
