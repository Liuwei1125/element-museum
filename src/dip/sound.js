// Exhibit 119. Quiet procedural foley for the slide and the meniscus.
// No continuous reaction sound. All voices pass through SoundStage's fader.
const clamp = (x, min = 0) => Math.max(min, Math.min(1, Number.isFinite(x) ? x : 0))

// Short, non-musical contact transients. A soft band of friction from the
// guide contrasts with a small displacement of water on entry or release.
function textures(ctx) {
  let state = 119
  const noise = () => ((state = Math.imul(state, 1664525) + 1013904223) >>> 0) / 2147483648 - 1
  function make(direction) {
    const rate = 32000
    const buffer = ctx.createBuffer(1, direction ? 7680 : 35200, rate)
    const data = buffer.getChannelData(0)
    let low = 0, high = 0, drift = 0, phase = 0
    for (let i = 0; i < data.length; i++) {
      const t = i / rate
      high += (noise() - high) * (direction ? 0.33 : 0.51)
      low += (high - low) * (direction ? 0.037 : 0.137)
      drift += (noise() - drift) * 0.009
      const band = high - low
      if (direction) {
        // The capillary bridge breaks a little later on withdrawal.
        const age = Math.max(0, t - (direction > 0 ? 0.005 : 0.031))
        const hz = (direction > 0 ? 452 : 714) * (1 - 0.64 * Math.exp(-age * 92))
        phase += (Math.PI * 2 * hz) / rate
        const drop = Math.sin(phase) * Math.min(1, age * 800) * Math.exp(-age * 46)
        data[i] = Math.min(1, t * 333) * ((0.52 * band + 0.72 * low) * Math.exp(-t * 27) + 0.31 * drop)
      } else {
        const grain = clamp(0.61 + 2.74 * drift)
        const seam = Math.min(1, i / 280, (data.length - 1 - i) / 280)
        data[i] = (0.66 * band + 0.49 * low) * grain * seam
      }
    }
    return buffer
  }
  return { slide: make(0), enter: make(1), leave: make(-1) }
}

export function dipSound(fx, onCaption) {
  let previous, immersed, cooldown = 0, bus, bank
  function silence() {
    if (!bus) return
    const { ctx, output, voices } = bus
    bus = null
    const now = ctx.currentTime
    output.gain.setTargetAtTime(0, now, 0.004)
    for (const voice of voices) voice.stop(now + 0.025)
  }

  function channel(ctx, pan) {
    const panner = ctx.createStereoPanner()
    const output = ctx.createGain()
    panner.pan.value = pan
    panner.connect(output).connect(fx.fader)
    const voices = new Set()
    const channel = { ctx, output, panner, voices, loc: pan }
    channel.play = (buffer, level, speed, loop = false) => {
      const source = ctx.createBufferSource()
      const amp = ctx.createGain()
      source.buffer = buffer
      source.loop = loop
      source.playbackRate.value = speed
      amp.gain.value = level
      source.connect(amp).connect(panner)
      voices.add(source)
      source.onended = () => {
        voices.delete(source)
        source.disconnect()
        amp.disconnect()
        if (!voices.size) {
          panner.disconnect()
          output.disconnect()
          if (bus === channel) bus = null
        }
      }
      source.start()
      return { source, gain: amp.gain }
    }
    return channel
  }

  // Called at 30 Hz by the interactive exhibit. Subtle finger jitter around
  // the surface must not retrigger either a sound or an accessibility cue.
  function step(depth, wet, pan = 0) {
    depth = clamp(depth)
    wet = clamp(wet)
    const speed = clamp(Math.abs(depth - (previous ?? depth)) * 30 / 1.6)
    previous = depth
    const nowWet = immersed ? wet > 0.002 : wet >= 0.014
    const crossing = immersed === undefined || nowWet === immersed ? 0 : nowWet ? 1 : -1
    immersed = nowWet
    cooldown = Math.max(0, cooldown - 1)
    const trigger = crossing && !cooldown
    if (trigger) {
      cooldown = 5
      if (nowWet) onCaption?.('铁片入液', 'Strip dips in')
      else onCaption?.('铁片出液', 'Strip lifts')
    }
    const ctx = fx?.ctx
    if (!fx?.enabled || !fx.fader || ctx?.state !== 'running' || globalThis.document?.hidden) {
      silence()
      return
    }
    if (bus && bus.ctx !== ctx) silence()
    const loc = clamp(pan, -1) * 0.65
    const now = ctx.currentTime
    if (bus && loc !== bus.loc) {
      bus.panner.pan.setTargetAtTime(loc, now, 0.029)
      bus.loc = loc
    }
    if (!trigger && speed < 0.015) return
    bank ??= textures(ctx)
    bus ??= channel(ctx, loc)
    if (trigger) {
      const level = (0.16 + 0.24 * speed) * (nowWet ? 1 : 0.73)
      bus.play(nowWet ? bank.enter : bank.leave, level, 0.87 + 0.24 * speed)
    }
    if (speed < 0.015) return
    const rate = (0.76 + 0.39 * speed) * (1 - wet * 0.24)
    if (!bus.slide || now >= bus.slide.end) bus.slide = bus.play(bank.slide, 0, rate, true)
    const slide = bus.slide
    slide.source.playbackRate.setTargetAtTime(rate, now, 0.031)
    slide.gain.cancelScheduledValues(now)
    slide.gain.setTargetAtTime(0.091 * Math.sqrt(speed) * (1 - 0.43 * wet), now, 0.012)
    // A short watchdog fade prevents held or backgrounded controls from
    // leaving a looping source audible if the simulation clock is paused.
    slide.gain.setTargetAtTime(0, now + 0.045, 0.019)
    slide.end = now + 0.18
    slide.source.stop(slide.end)
  }
  function stop() {
    silence()
    previous = immersed = undefined
    cooldown = 0
  }
  return { step, stop }
}
