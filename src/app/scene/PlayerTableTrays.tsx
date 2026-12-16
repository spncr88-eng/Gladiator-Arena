import { FloatingDiceTray } from '../dice/floatingTray'
import { playerTableTrayParams, playerTableTrayPlaces } from './playerTableTrayLayout'

/** Each player's dice tray, sitting on the table to the right of their board. */
export function PlayerTableTrays({ awayTeam = null, awayTeams = [] }: { awayTeam?: string | null; awayTeams?: string[] }) {
  return (
    <group name="PlayerTableTrays">
      {playerTableTrayPlaces().filter((place) => place.player !== awayTeam && !awayTeams.includes(place.player)).map((place) => (
        <group
          key={place.player}
          name={`Player_tray_${place.player}`}
          position={[place.x, place.y, place.z]}
          rotation={[0, place.yaw, 0]}
        >
          <FloatingDiceTray params={playerTableTrayParams(place.player)} />
        </group>
      ))}
    </group>
  )
}
