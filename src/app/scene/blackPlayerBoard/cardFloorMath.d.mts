export type Region = { id: string; group: string; groupIndex: number; controlIndex: number; edgeControlIndex: number; x: number; z: number; halfWidth: number; halfDepth: number; floor: number; rim: number; bottom: number }
export type Influence = { weight: number; gradient: number[] }
export const EQUIPMENT_IDS: string[]
export const REACTION_IDS: string[]
export function createFloorRegions(groups: Record<string, { id: string; position: number[]; floorY: number; rimY: number }[]>, scale: number): Region[]
export function floorInfluence(region: Region, x: number, y: number, z: number): Influence | null
export function edgeInfluence(region: Region, side: number, x: number, y: number, z: number): Influence | null
