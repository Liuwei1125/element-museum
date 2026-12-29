import './occupancy.css'
const colors = { s: '#72efe2', p: '#91b6ff', d: '#ffbb7c', f: '#e5a6ff' }
// A polar counting chart. Each dot is an occupation, not an orbital path.
// The radius encodes the index of the shell only.
export function occupancy(model, state, tr) {
  const { shells, orbitals, electrons, element } = model
  const render = (count, i) => {
    const k = i + 1,
      selected = k === state.shell
    const r = 84 + (shells.length === 1 ? 64 : (i * 196) / (shells.length - 1))
    let j = 0
    const gap = 0.26
    const dots = orbitals
      .filter((sub) => sub.n === k)
      .map((sub) => {
        const on = state.active === sub.label
        const hue = colors[sub.kind]
        return Array.from({ length: sub.count }, () => {
          const theta = gap + ((Math.PI * 2 - gap * 2) * (j++ + 0.5)) / count
          const x = (r * Math.sin(theta)).toFixed(2),
            y = (-r * Math.cos(theta)).toFixed(2)
          const radius = Math.min(9, (1.95 * r) / count)
          return `<g transform="translate(${x} ${y})" opacity="${on ? 1 : selected ? 0.78 : 0.58}" fill="${hue}">
       <circle r="${radius * 1.85}" opacity=".15"/><circle r="${radius}" stroke="${on ? 'white' : 'none'}" stroke-width="1.8"/></g>`
        }).join('')
      })
      .join('')
    return `<g data-shell="${k}" class="${selected ? 'on' : ''}">
     <circle r="${r}" fill="none" stroke="${selected ? '#547a92' : '#233345'}" stroke-width="${selected ? 2.5 : 1.5}"/>
     <rect x="-21" y="${-r - 12}" width="42" height="24" rx="10" fill="#0b1927"/>
     <text y="${-r + 7}" font-size="21" fill="${selected ? '#b6f9ed' : '#acbdd1'}">${'KLMNOPQ'[i]}</text>${dots}
     <circle r="${r}" fill="none" stroke="transparent" stroke-width="32" pointer-events="stroke"/>
   </g>`
  }
  return `<div class="at-wheel">
 <svg viewBox="-312 -311 624 622" text-anchor="middle" role="img" aria-label="${tr('分层电子数', 'Electrons per shell')} · ${shells.join(', ')}">
  <text y="-3" font-size="47" fill="white">${element.symbol}</text>
  <text y="32" font-size="23" fill="#88e8db">${electrons} e⁻</text>
  ${shells.map(render).join('')}
 </svg>
 <div class="at-wheel-key">${Object.entries(colors)
   .map(([kind, color]) => '<i style="color:' + color + '">● ' + kind + '</i>')
   .join('')}<b>n = ${state.shell}　·　${shells[state.shell - 1]} e⁻</b></div>
 </div>`
}
