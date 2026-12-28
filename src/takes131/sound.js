// The embedded movies carry their own AAC tracks. Decode that same track into
// Web Audio for sample-accurate starts after scrubbing. No secondary soundtrack.
// Unknown local files stay in the browser's streaming player, regardless of size.
export function filmSound(video, localFile) {
  let context,
    buffer,
    output,
    source,
    when,
    from,
    rate,
    version = 0
  let active = false,
    native = localFile || !window.AudioContext
  function stop() {
    if (source) {
      source.stop()
      source.disconnect()
      source = null
    }
  }
  function reset(own = localFile) {
    native = own || !window.AudioContext
    version++
    stop()
    active = false
    buffer = null
    video.muted = true
  }
  function follow() {
    if (
      !active ||
      native ||
      !buffer ||
      context.state !== 'running' ||
      video.paused ||
      video.seeking ||
      video.readyState < 2
    ) {
      stop()
      return
    }
    const now = context.currentTime,
      pos = video.currentTime
    if (source && rate === video.playbackRate && Math.abs(pos - from - (now - when) * rate) < 0.05) return
    stop()
    if (pos >= buffer.duration) return
    source = context.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = rate = video.playbackRate
    source.connect(output)
    when = now
    from = pos
    source.start(when, from)
  }
  function resume() {
    if (active && context?.state === 'suspended') context.resume()
  }
  async function toggle() {
    active = !active
    if (!active) {
      video.muted = true
      stop()
      return
    }
    const request = ++version
    if (!native) {
      try {
        if (!context) {
          context = new AudioContext()
          output = context.createGain()
          output.gain.value = 0.36
          output.connect(context.destination)
        }
        resume()
        if (!buffer) {
          // URL in the web build, data URI in the offline file. Never fetch user imports.
          const response = await fetch(video.src)
          if (!response.ok) throw Error('Movie unavailable')
          const decoded = await context.decodeAudioData(await response.arrayBuffer())
          if (request !== version) return
          buffer = decoded
        }
        follow()
        return
      } catch {
        if (request !== version) return
        native = true
      }
    }
    video.muted = !active
  }
  return {
    toggle,
    reset,
    follow,
    resume,
    stop,
    get on() {
      return active
    },
    destroy() {
      reset()
      output?.disconnect()
      context?.close()
    },
  }
}
