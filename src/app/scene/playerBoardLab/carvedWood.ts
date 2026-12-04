import * as THREE from 'three'

/** Irregular longitudinal fibers and a recessed, rounded chisel channel. */
export function carvedWood(face: string, seed: number) {
  const size = 512
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size
  const heightCanvas = document.createElement('canvas'); heightCanvas.width = heightCanvas.height = size
  const mask = document.createElement('canvas'); mask.width = mask.height = size
  const m = mask.getContext('2d')!, ctx = canvas.getContext('2d')!, hc = heightCanvas.getContext('2d')!
  const shield = new Path2D('M 0 -79 Q 25 -50 64 -52 L 60 -4 Q 49 48 0 85 Q -49 48 -60 -4 L -64 -52 Q -25 -50 0 -79 Z')
  if (face !== 'Blank') {
    m.translate(256,246); m.scale(1.13,1.13)
    m.strokeStyle = '#fff'; m.lineJoin = 'round'; m.lineWidth = 17
    m.filter = 'blur(2px)'; m.stroke(shield)
  }
  const carved = m.getImageData(0,0,size,size).data
  const channel = (x:number,y:number) => carved[(Math.max(0,Math.min(511,y))*size+Math.max(0,Math.min(511,x)))*4+3]/255
  const hash = (x:number,y:number) => {
    const v = Math.sin(x*127.1+y*311.7+seed*17.3)*43758.5453
    return v-Math.floor(v)
  }
  const noise = (x:number,y:number) => {
    const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy
    const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy)
    return (hash(ix,iy)*(1-u)+hash(ix+1,iy)*u)*(1-v)+(hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u)*v
  }
  const color = ctx.createImageData(size,size), height = hc.createImageData(size,size)
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const i=(y*size+x)*4
    const along=x*.9+y*.28, across=y*.9-x*.28
    const flow=across+noise(along*.008,across*.014)*13
    const broad=noise(along*.009,flow*.033)-.5
    const fiber=noise(along*.025,flow*.75)-.5
    const fine=noise(along*.11,flow*1.8)-.5
    const pores=Math.pow(noise(along*.06,flow*1.1),8)
    const grain=1+broad*.13+fiber*.11+fine*.045-pores*.16
    const cut=channel(x,y)
    // The bottom is darker wood, with directional light on the cut walls.
    const wall=(channel(x+2,y)-channel(x-2,y))*.36+(channel(x,y+2)-channel(x,y-2))*.55
    const light=grain*(1-cut*.57)+wall
    for(let k=0;k<3;k++) color.data[i+k]=[159,91,43][k]*Math.max(.18,light)
    color.data[i+3]=255
    // Everything in the groove lies BELOW the continuous wood face.
    const h=190-cut*150+fiber*3+fine*2
    height.data[i]=height.data[i+1]=height.data[i+2]=h; height.data[i+3]=255
  }
  ctx.putImageData(color,0,0); hc.putImageData(height,0,0)
  const map=new THREE.CanvasTexture(canvas); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=16
  const bump=new THREE.CanvasTexture(heightCanvas); bump.anisotropy=16
  return {map,bump}
}
