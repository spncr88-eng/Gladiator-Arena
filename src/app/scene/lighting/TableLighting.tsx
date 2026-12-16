import { useLightingBrightness } from './lightingPreference'

/** Only the light rig subscribes, so moving the slider does not redraw the match UI. */
export function TableLighting({ stoneUnlit = false }: { stoneUnlit?: boolean }) {
  const brightness = useLightingBrightness() / 100
  const level = stoneUnlit ? 0 : brightness
  return <>
    <ambientLight intensity={.8 * level} color="#f4f0e8"/>
    <directionalLight castShadow={!stoneUnlit} position={[10, 18, 7]} intensity={1.7 * level} color="#ffd9a3"
      shadow-mapSize={[2048, 2048]} shadow-bias={-.00015} shadow-normalBias={.025}>
      <orthographicCamera attach="shadow-camera" args={[-18, 18, 18, -18, .5, 50]}/>
    </directionalLight>
    <hemisphereLight args={['#edf1f7', '#7a6a56', .5 * level]}/>
    {!stoneUnlit && <directionalLight position={[-7, 9, -5]} intensity={.35 * brightness} color="#e4eaf2"/>}
  </>
}
