// The two camera cuts at 27.661 s and 38.872 s end continuous shots.
// Positions are visual landmarks, not estimates of chemical rates.
export const studioShots = [
  {
    id: 'lift',
    first: 0,
    end: 828,
    camera: [1.36, 0, -0.047, -0.246],
    keys: [
      [0, 0.026],
      [100, 0.126],
      [123, 0.226],
      [164, 0.49],
      [206, 0.678],
      [353, 0.743],
      [491, 0.8],
      [659, 0.864],
      [827, 0.954],
    ],
  },
  {
    id: 'rotate',
    first: 828,
    end: 1164,
    camera: [1.56, 0, 0.153, -0.246],
    keys: [
      [0, 0.652],
      [58, 0.728],
      [153, 0.823],
      [220, 0.92],
      [335, 0.999],
    ],
  },
]
