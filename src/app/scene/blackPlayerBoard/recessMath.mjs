// Board-space footprint measured against the source mesh. The transition ends
// before the outer gold rail, the gladiator pocket, and the equipment panel.
const X = [-8.18, -8.07, -5.48, -5.32]
const Z = [-.05, .10, 3.65, 3.75]
function band(value, [outerMin, innerMin, innerMax, outerMax]) {
  if (value <= outerMin || value >= outerMax) return [0, 0]
  if (value >= innerMin && value <= innerMax) return [1, 0]
  const left = value < innerMin
  const width = left ? innerMin - outerMin : outerMax - innerMax
  const t = left ? (value - outerMin) / width : (outerMax - value) / width
  return [t * t * (3 - 2 * t), (left ? 1 : -1) * 6 * t * (1 - t) / width]
}

/** Vertical compression with a positive Jacobian; floors and underside stay put. */
export function recessShift(x, y, z) {
  const [wx, dx] = band(x, X), [wz, dz] = band(z, Z)
  if (!wx || !wz) return null
  const slopeX = -.005982651716726181, slopeZ = -.006638077870708969
  const floor = .6899398406343579 + slopeX * x + slopeZ * z
  const height = y - floor
  if (height <= 0) return null
  const feather = .03, compression = .72
  const h = height < feather ? height * height / (2 * feather) : height - feather / 2
  const dh = Math.min(1, height / feather)
  return {
    offset: -compression * wx * wz * h,
    gradient: [
      -compression * (dx * wz * h - wx * wz * dh * slopeX),
      -compression * wx * wz * dh,
      -compression * (wx * dz * h - wx * wz * dh * slopeZ),
    ],
  }
}
