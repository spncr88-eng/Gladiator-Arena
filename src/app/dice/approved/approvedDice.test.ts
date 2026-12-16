import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { Matrix4, Vector3 } from 'three'
import { approvedDice, approvedDieId, approvedFaceIndex, type ApprovedDieId } from './approvedDice'
import { BY_ID } from '../../scene/playerBoardLab/componentCatalog'
import { facesForColor, type DieColor } from '../../../data'

describe('approved sculpted dice face contract', () => {
  for (const id of Object.keys(approvedDice) as ApprovedDieId[]) {
    it(`${id}: maps all eight tabletop outcomes to distinct physical faces`, () => {
      const spec = approvedDice[id]
      const mapped = BY_ID[id].faces!.map((symbol, i) => approvedFaceIndex(id, symbol, i))
      expect(new Set(mapped).size).toBe(8)
      expect(spec.normals).toHaveLength(8)
      spec.normals.forEach(normal => expect(new Vector3(...normal).length()).toBeCloseTo(1, 5))
    })
    it(`${id}: its mounted artwork points along the recorded result normal`, () => {
      const bytes = readFileSync(new URL(`../../../../public/models/dice/finalized/${id}.glb`, import.meta.url))
      const glb = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString())
      const symbols: Record<string, string> = {}
      for (const node of glb.nodes) {
        const face = node.extras?.major_face
        if (face === undefined) continue
        // Source sculptures were fitted before mounting: their front axes are
        // the third column of mount_basis in the archived attack-die layout.
        // The white dagger was authored facing +Z, unlike the older single-hit swords.
        const axis = node.extras.outcome === 'single' && id !== 'white'
          ? [0.07352123244401834, 0.7088561158295469, 0.7015109660090572]
          : node.extras.outcome === 'critical'
            ? [-0.15411651643185553, 0.17325329586967608, 0.9727442597277068]
            : [0, 0, 1]
        const normal = new Vector3(...axis).transformDirection(new Matrix4().fromArray(node.matrix))
        expect(normal.dot(new Vector3(...approvedDice[id].normals[face]))).toBeGreaterThan(.999)
        const outcome = node.extras.outcome ?? (node.extras.shields_on_face === 2 ? 'doubleShield' : 'shield')
        expect(approvedDice[id].outcomes[face]).toBe(outcome)
        symbols[face] = outcome
      }
      approvedDice[id].outcomes.forEach((outcome, face) => {
        if (outcome !== 'blank') expect(symbols[face]).toBe(outcome)
        else expect(symbols[face]).toBeUndefined()
      })
    })
  }
  it('preserves each automated result, including legacy black weighting and red options', () => {
    for (const color of ['black', 'red', 'white', 'wood', 'bronze', 'silver', 'gold'] as DieColor[]) {
      const id = approvedDieId(color)!
      for (const red of ['C', 'D', 'E'] as const) {
        facesForColor(color, red).forEach((face, i) => {
          const outcome = ({hit:'single',doubleHit:'double'} as Record<string,string>)[face.symbol] ?? face.symbol
          expect(approvedDice[id].outcomes[approvedFaceIndex(id, face.symbol, i)]).toBe(outcome)
        })
      }
    }
  })
  it('uses the approved steel result counts in both roll paths', () => {
    expect(approvedDice.steel.outcomes.filter(f => f === 'blank')).toHaveLength(2)
    expect(approvedDice.steel.outcomes.filter(f => f === 'shield')).toHaveLength(4)
    expect(approvedDice.steel.outcomes.filter(f => f === 'doubleShield')).toHaveLength(2)
    expect(facesForColor('gold').map(f => f.symbol).sort()).toEqual([...approvedDice.steel.outcomes].sort())
  })
})
