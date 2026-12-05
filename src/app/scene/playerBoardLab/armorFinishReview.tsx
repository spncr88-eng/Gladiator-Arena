import { Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { ComponentDie } from './ComponentPieces'
import { HeroEnvironment } from './HeroBoard'
import { APPROVED_ARMOR_FINISHES, TAN_WOOD_VARIANTS } from './tanWoodDice'
import { BY_ID } from './componentCatalog'

function Review() {
  const entries = Object.entries(APPROVED_ARMOR_FINISHES)
  return <main style={{color:'#eee0c5',fontFamily:'Georgia,serif',padding:28,maxWidth:1600,margin:'auto'}}>
    <h1 style={{margin:'0 0 8px'}}>Armor dice · selected set</h1>
    <p style={{color:'#baa98c'}}>Dark walnut · Aged bronze · Original polished black iron · Neutral brushed steel (Steel 5)</p>
    <div style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:18}}>
      {entries.map(([tier,variant])=><article key={tier+variant} style={{border:'1px solid #66543b',borderRadius:12,overflow:'hidden',background:'#24201a'}}>
        <h2 style={{margin:'18px 20px 8px',textTransform:'capitalize'}}>{tier}</h2>
        <p style={{margin:'0 20px 16px',color:'#baa98c'}}>{TAN_WOOD_VARIANTS[variant].name}</p>
        <div style={{height:320}}><Canvas camera={{position:[2.5,3.8,4.7],fov:35}} dpr={[1,1.5]}>
          <color attach="background" args={['#29251f']}/><ambientLight intensity={.65}/><directionalLight position={[-3,7,5]} intensity={3}/>
          <Suspense fallback={null}><HeroEnvironment/><ComponentDie id={tier} woodVariant={variant} diameter={2.3} studyFace={BY_ID[tier].faces!.indexOf('Block')}/></Suspense>
          <OrbitControls target={[0,.65,0]} enablePan={false} minDistance={3.5} maxDistance={9}/>
        </Canvas></div><p style={{margin:'14px 20px 20px',color:'#baa98c',fontSize:13}}>Drag to rotate · Scroll to zoom</p>
      </article>)}
    </div>
  </main>
}
createRoot(document.getElementById('root')!).render(<Review/> )
