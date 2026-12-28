// All photographs are local. Provenance and reuse terms travel with the offline edition.
import catalog from './specimen-photos/catalog.json'

const files = import.meta.glob('./specimen-photos/*.webp', { eager: true, import: 'default' })
export const photos = Object.fromEntries(
  catalog.map(({ z, ...record }) => [z, { ...record, src: files[`./specimen-photos/${z}.webp`] ?? '' }]),
)
