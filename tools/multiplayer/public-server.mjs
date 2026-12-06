// Public distribution server: compiled game assets and the room API only.
// The Master Design Lab remains on its reserved port 5200.
import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {stat,realpath} from 'node:fs/promises'
import {resolve,extname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createRoomHandler} from './rooms.ts'
const root=await realpath(fileURLToPath(new URL('../../dist',import.meta.url)))
const rooms=createRoomHandler()
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.woff2':'font/woff2','.pdf':'application/pdf'}
createServer((req,res)=>void rooms(req,res,()=>void (async()=>{
  try{
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return}
    const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    const target=await realpath(resolve(root,'.'+(path==='/'?'/index.html':path)))
    if(!target.startsWith(root+sep)||!mime[extname(target)])throw Error('Not public')
    const info=await stat(target);if(!info.isFile())throw Error('Not a file')
    res.writeHead(200,{'Content-Type':mime[extname(target)],'Content-Length':info.size,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cache-Control':target.endsWith('.html')?'no-cache':'public, max-age=3600'})
    if(req.method==='HEAD')res.end();else createReadStream(target).pipe(res)
  }catch{res.writeHead(404);res.end('Not found')}
})())).listen(5201,'127.0.0.1',()=>console.log('Multiplayer public gateway ready on 127.0.0.1:5201; Master remains on 5200.'))
