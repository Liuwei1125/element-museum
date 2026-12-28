// Fixed test deck. Change edition when regenerating material to keep past answers attributable.
// Photo and rendered crops use normalized centre coordinates and a fraction of the shorter edge.
export const edition = '8.2-R1'
export const samples = [
  // element, alternate sample, backdrop, zoom, light, [photo detail], [model detail]
  [6, false, '#c6c3bf', 1, -18, [0.5, 0.51, 0.55], [0.5, 0.51, 0.55]],
  [16, true, '#e9e5dd', 1.05, 28, [0.45, 0.58, 0.52], [0.57, 0.52, 0.5]],
  [45, true, '#cccbca', 0.98, -40, [0.51, 0.55, 0.55], [0.47, 0.5, 0.5]],
  [75, true, '#787672', 0.93, 87, [0.49, 0.52, 0.54], [0.51, 0.49, 0.55]],
  [76, false, '#b3aba1', 0.99, 45, [0.47, 0.42, 0.55], [0.5, 0.45, 0.55]],
  [32, true, '#e6e7e6', 1, -56, [0.44, 0.5, 0.48], [0.49, 0.53, 0.49]],
  [13, true, '#dadddf', 1, 60, [0.51, 0.46, 0.54], [0.5, 0.46, 0.49]],
  [24, false, '#919392', 1.12, 32, [0.52, 0.61, 0.52], [0.48, 0.51, 0.49]],
  [42, true, '#ececf3', 1.04, 52, [0.53, 0.47, 0.36], [0.51, 0.48, 0.34]],
  [51, true, '#c3cccf', 1.03, 18, [0.52, 0.51, 0.48], [0.53, 0.51, 0.5]],
  [79, false, '#5f5449', 1.12, -12, [0.4, 0.56, 0.49], [0.42, 0.55, 0.5]],
  [83, false, '#c4bfc1', 1.11, 17, [0.5, 0.49, 0.5], [0.47, 0.53, 0.52]],
  [80, false, '#3b2c21', 1.13, -7, [0.46, 0.53, 0.52], [0.45, 0.52, 0.48]],
].map(([z, sample, background, zoom, light, real, model]) => ({
  z,
  sample,
  background,
  zoom,
  light,
  real,
  model,
}))
// One continuous extract per scene. No embedded audio or flashes.
export const movies = [
  // z, first local frame, crop WxH:X:Y. 24 fps for three seconds.
  [47, 25, '336:216:72:20'],
  [50, 21, '336:216:32:32'],
  [10, 22, '308:198:0:55'],
].map(([z, first, crop]) => ({ z, first, crop }))
