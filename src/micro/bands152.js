// Reference positions for selected molecular systems. These band markers
// do not identify individual rotational lines or encode line strengths.
// See docs/atomic-world/bands152.md for assignments and sample conditions.
export const bandSources = {
  b: 'https://uhmreactiondynamics.org/publication_papers/p585_SI.pdf#page=15',
  ca: 'https://pubs.acs.org/doi/10.1021/ed4008149',
  cu: 'https://www.nature.com/articles/248326a0',
}
const cuOH = 'https://webbook.nist.gov/cgi/cbook.cgi?ID=C12125212&Mask=187F'

export const bands = {
  // Table S3, rows e–h, reference wavelength column. Vibrational
  // branches sharing an electronic system can give different colours.
  b: [492.7, 518.1, 546.5, 581.2].map((nm) => ({
    nm,
    label: 'BO₂',
    from: 'A ²Πᵤ',
    to: 'X ²Πg',
    feature: 'reference',
    url: bandSources.b,
  })),
  // Peaks attributed to CaOH in the low-temperature flame of Fig. 3.
  ca: [554, 622].map((nm) => ({
    nm,
    label: 'CaOH',
    from: null,
    to: null,
    feature: 'maximum',
    url: bandSources.ca,
  })),
  cu: [
    { nm: 429, label: 'CuH', from: null, to: null, feature: 'centre', url: bandSources.cu },
    // B–X gas-phase band origin, T0 = 18406.779 cm⁻¹, approximately
    // 543.1 nm in standard air. A reference inside a diffuse green region.
    { nm: 543.1, label: 'CuOH', from: 'B', to: 'X', feature: 'origin', url: cuOH },
  ],
}
