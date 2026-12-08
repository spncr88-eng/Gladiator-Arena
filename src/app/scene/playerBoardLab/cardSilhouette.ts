/** Hide only dark exterior connected to the image boundary; enclosed art stays intact. */
export function clearCardExterior(data: Uint8ClampedArray, width: number, height: number) {
  const visited = new Uint8Array(width * height)
  const queue = new Uint32Array(width * height)
  let head = 0, tail = 0
  const marginX = Math.ceil(width * 0.12), marginY = Math.ceil(height * 0.12)
  const visit = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return
    if (x >= marginX && x < width - marginX && y >= marginY && y < height - marginY) return
    const p = y * width + x, i = p * 4
    if (visited[p]) return
    visited[p] = 1
    if (data[i + 3] !== 0 && Math.max(data[i], data[i + 1], data[i + 2]) > 75) return
    queue[tail++] = p
  }
  for (let x = 0; x < width; x++) { visit(x, 0); visit(x, height - 1) }
  for (let y = 0; y < height; y++) { visit(0, y); visit(width - 1, y) }
  while (head < tail) {
    const p = queue[head++], x = p % width, y = Math.floor(p / width)
    data[p * 4 + 3] = 0
    visit(x - 1, y); visit(x + 1, y); visit(x, y - 1); visit(x, y + 1)
  }
}

export function applyCardSilhouette(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
  clearCardExterior(pixels.data, canvas.width, canvas.height)
  ctx.putImageData(pixels, 0, 0)
}
