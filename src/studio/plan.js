// Pure planning step for the offscreen renderer. Bounds describe the current
// specimen depth pass, not the maximum capabilities of a user's graphics card.
export function planFrame(options) {
  const {
    width,
    height,
    n = 1,
    crop = { x: 0, y: 0, w: width, h: height },
    pad = Math.max(24, Math.min(96, 2 * Math.ceil(height * 0.045))),
    budgetMiB = Infinity,
  } = options
  if (
    !crop ||
    ![width, height, n, crop.x, crop.y, crop.w, crop.h, pad].every(Number.isSafeInteger) ||
    Math.min(width, height, crop.w, crop.h, n) < 1 ||
    Math.min(crop.x, crop.y, pad) < 0 ||
    crop.x + crop.w > width ||
    crop.y + crop.h > height ||
    Math.max(width, height) > 8192 ||
    crop.w * crop.h > 33177600 ||
    n > 128 ||
    typeof budgetMiB !== 'number' ||
    !(budgetMiB > 0)
  )
    throw RangeError('Unsupported print area or exposure settings')
  const limit = 1240 - 2 * pad
  if (limit < 1) throw RangeError('Frame too tall for the padded depth pass')
  const split = (length) => Math.ceil(length / Math.ceil(length / limit))
  const { tw = split(crop.w), th = split(crop.h) } = options
  if (![tw, th].every(Number.isSafeInteger) || Math.min(tw, th) < 1 || Math.max(tw, th) > limit)
    throw RangeError('Reduce tile dimensions to preserve full-resolution depth')
  const columns = Math.ceil(crop.w / tw)
  const rows = Math.ceil(crop.h / th)
  const tiles = columns * rows
  const exposures = tiles * n
  const outputBytes = 4 * crop.w * crop.h
  const rw = Math.min(tw, crop.w),
    rh = Math.min(th, crop.h)
  // RGB accumulation + coverage, 2D canvas, readback and final tile.
  const workBytes = 28 * rw * rh
  // Main colour and depth, a framebuffer copy, extra colour and depth for masking.
  const targetBytes = 20 * (rw + 2 * pad) * (rh + 2 * pad)
  const shadowScale = Math.min(1, 1152 / Math.max(width, height))
  const shadowWidth = Math.max(1, Math.round(width * shadowScale))
  const shadowHeight = Math.max(1, Math.round(height * shadowScale))
  const bufferMiB =
    (outputBytes + (n > 1 ? workBytes : 0) + targetBytes + 4 * shadowWidth * shadowHeight) / 1048576
  if (bufferMiB > budgetMiB) throw RangeError('Print buffers exceed selected budget')
  return {
    width,
    height,
    crop: { ...crop },
    tw,
    th,
    pad,
    n,
    columns,
    rows,
    tiles,
    exposures,
    outputBytes,
    workBytes: n > 1 ? workBytes : 0,
    shadowWidth,
    shadowHeight,
    targetBytes,
    bufferMiB,
  }
}
