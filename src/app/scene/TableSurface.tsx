/**
 * Simple wooden table the arena and dice station rest on.
 * Presentation-only — does not affect hex rules or hit-testing.
 */

export const TABLE = {
  /** World Y of the tabletop upper face. Arena floor sits just above this. */
  topY: -0.02,
  width: 26,
  depth: 26,
  thickness: 0.55,
  color: '#6b4e32',
  edgeColor: '#4a3422',
} as const

export function TableSurface() {
  const y = TABLE.topY - TABLE.thickness / 2

  return (
    <group>
      <mesh position={[0, y, 0]} receiveShadow castShadow>
        <boxGeometry args={[TABLE.width, TABLE.thickness, TABLE.depth]} />
        <meshStandardMaterial
          color={TABLE.color}
          roughness={0.82}
          metalness={0.04}
        />
      </mesh>
      {/* Slightly darker apron under the rim for a bit of table depth */}
      <mesh position={[0, y - TABLE.thickness * 0.35, 0]} receiveShadow>
        <boxGeometry
          args={[TABLE.width * 0.97, TABLE.thickness * 0.35, TABLE.depth * 0.97]}
        />
        <meshStandardMaterial
          color={TABLE.edgeColor}
          roughness={0.9}
          metalness={0}
        />
      </mesh>
      {(
        [
          [-TABLE.width * 0.42, -TABLE.depth * 0.4],
          [TABLE.width * 0.42, -TABLE.depth * 0.4],
          [-TABLE.width * 0.42, TABLE.depth * 0.4],
          [TABLE.width * 0.42, TABLE.depth * 0.4],
        ] as const
      ).map(([x, z], i) => (
        <mesh key={i} position={[x, y - TABLE.thickness - 0.55, z]} castShadow>
          <boxGeometry args={[0.45, 1.1, 0.45]} />
          <meshStandardMaterial
            color={TABLE.edgeColor}
            roughness={0.88}
            metalness={0}
          />
        </mesh>
      ))}
    </group>
  )
}
