// Keep a full bilingual capture record with the original even if its separate
// JSON file is lost. Blob slices leave the compressed image stream untouched.
const encode = (str) => new TextEncoder().encode(str)
const buffer = (...bytes) => new Uint8Array(bytes)
const escapeXML = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
function int32(value) {
  const bytes = new Uint8Array(4)
  new DataView(bytes.buffer).setUint32(0, value, false)
  return bytes
}
function crc32(bytes) {
  let c = 0xffffffff
  for (const byte of bytes) {
    c ^= byte
    for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0)
  }
  return (c ^ 0xffffffff) >>> 0
}

export async function embedRecord(blob, record) {
  const info = escapeXML(JSON.stringify(record))
  const title = escapeXML(record.name + ' ' + record.english + ' / 三维模拟 · 3D simulation')
  const xmp = `<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:em="urn:element-museum:camera:1.0/">
  <dc:title><rdf:Alt><rdf:li xml:lang="x-default">${title}</rdf:li></rdf:Alt></dc:title>
  <dc:rights><rdf:Alt><rdf:li xml:lang="x-default">${escapeXML(record.usage)}</rdf:li></rdf:Alt></dc:rights>
  <xmp:CreatorTool>Element Museum ${record.version}</xmp:CreatorTool><xmp:CreateDate>${record.createdAt}</xmp:CreateDate>
  <em:Capture>${info}</em:Capture></rdf:Description></rdf:RDF></x:xmpmeta>`
  const type = blob.type
  if (type === 'image/jpeg') {
    const data = encode('http://ns.adobe.com/xap/1.0/\0' + xmp)
    const size = data.length + 2
    if (size > 65535) throw RangeError('Oversized camera metadata')
    const header = new Uint8Array(await blob.slice(0, 6).arrayBuffer())
    const p = header[2] === 255 && header[3] === 224 ? 4 + header[4] * 256 + header[5] : 2
    return new Blob([blob.slice(0, p), buffer(255, 225, size >> 8, size), data, blob.slice(p)], { type })
  }
  if (type === 'image/png') {
    const block = encode('iTXtXML:com.adobe.xmp\0\0\0\0\0' + xmp)
    return new Blob([blob.slice(0, 33), int32(block.length - 4), block, int32(crc32(block)), blob.slice(33)], {
      type,
    })
  }
  return blob
}
