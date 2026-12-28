// Initial model control values, shared by the gallery and the XR mounts.
// These are normalized animation inputs, not physical measurements.
// The tube control closes the discharge. Zero keeps the neon lit.
const action = { 83: 0.32, 10: 0, 14: 0.25, 80: 0.25, 31: 0.2, 6: 0.12, 8: 0.4 }
export const displayAction = (z) => action[z] ?? 0
