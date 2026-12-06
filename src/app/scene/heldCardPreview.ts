import type { Texture } from 'three'
export type CardPeekArt = { front: Texture; back?: Texture; title?: string }
/** Pointer-transparent, and redraws only when the hovered card or face changes. */
export function createHeldCardPreview() {
  const overlay = document.createElement('div')
  overlay.setAttribute('role', 'img')
  overlay.setAttribute('aria-label', 'Card close-up')
  Object.assign(overlay.style, { position:'fixed', inset:'0', zIndex:'10000', display:'none', pointerEvents:'none', background:'#0008', alignItems:'center', justifyContent:'center' })
  const canvas = document.createElement('canvas')
  Object.assign(canvas.style, { maxWidth:'85vw', maxHeight:'88vh', width:'auto', height:'auto', objectFit:'contain', filter:'drop-shadow(0 12px 30px #000a)' })
  overlay.append(canvas); document.body.append(overlay)
  let current: Texture | undefined
  return {
    show(art: CardPeekArt, back: boolean) {
      const texture = back ? art.back : art.front
      if (!texture) { this.hide(); return }
      overlay.setAttribute('aria-label', back ? 'Card back close-up' : `${art.title ?? 'Card'} close-up`)
      if (texture !== current) {
        const image = texture.image as HTMLImageElement | HTMLCanvasElement
        const width = image.width * texture.repeat.x, height = image.height * texture.repeat.y
        canvas.width = Math.round(width); canvas.height = Math.round(height)
        canvas.getContext('2d')!.drawImage(image, image.width * texture.offset.x, image.height * (1 - texture.offset.y - texture.repeat.y), width, height, 0, 0, canvas.width, canvas.height)
        current = texture
      }
      overlay.style.display = 'flex'
    },
    hide() { overlay.style.display = 'none' },
    dispose() { overlay.remove() },
  }
}
