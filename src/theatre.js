import { openDip } from './dip/index.js'
import { tr, demo, translateControls } from './i18n/index.js'
import { studyButton } from './study.js'
import { hands } from './hands.js'
import { SoundStage } from './audio.js'
import { peak } from './experiments/index.js'
export function theatre(viewer, icon, advance) {
  const panel = document.querySelector('#properties')
  let closeDip
  let z,
    playing = false,
    repeat = false,
    t = 0,
    rate = 1,
    range,
    clock,
    playButton,
    stages,
    currentStage = -1,
    step
  const fx = viewer ? new SoundStage() : null
  const hand = viewer
    ? hands(
        viewer,
        fx,
        icon,
        (v) => go(v, true),
        (p) => {
          t = p
          if (p > 0 || z === 52) viewer.model.seek(p)
          draw()
        },
      )
    : null
  function arm() {
    fx.silence()
    state(false)
    viewer.reset()
    hand.reset()
  }
  function state(value) {
    if (value) fx.unlock()
    else fx.silence()
    if (!viewer) return
    viewer.playing = playing = value
    viewer.dirty = true
    playLabel()
  }
  function playLabel() {
    const label = playing
      ? tr('暂停实验', 'Pause experiment')
      : t >= 1
        ? tr('重播实验', 'Replay experiment')
        : tr('播放实验', 'Play experiment')
    playButton.title = label + tr('（空格）', ' (Space)')
    playButton.setAttribute('aria-label', label)
    playButton.innerHTML = icon(playing ? 'Pause' : t >= 1 ? 'RotateCcw' : 'Play')
  }
  function draw() {
    const pos = Math.min(t, 1)
    const percent = Math.round(pos * 1000)
    range.value = percent
    range.style.setProperty('--percent', percent / 10 + '%')
    clock.textContent = (percent / 100).toFixed(1).padStart(4, '0') + ' s'
    const i =
      pos <
      ({
        1: 0.06,
        11: 0.26,
        12: 0.065,
        19: 0.31,
        22: 0.1,
        26: 0.175,
        34: 0.09,
        60: 0.156,
        13: 0.05,
        52: 0.05,
        75: 0.1,
        49: 0.12,
        73: 0.4,
        35: 0.002,
        46: 0.24,
      }[z] ?? 0.255)
        ? 0
        : pos <
            ({
              1: 0.65,
              11: 0.77,
              12: 0.8,
              19: 0.613,
              34: 0.66,
              13: 0.53,
              60: 0.94,
              52: 0.55,
              75: 0.6,
              49: 0.6,
              73: 0.55,
              35: 0.73,
              46: 0.62,
            }[z] ?? 0.753)
          ? 1
          : 2
    if (currentStage !== i) {
      currentStage = i
      stages.forEach((n, j) => n.setAttribute('aria-pressed', i === j))
      step.textContent = demo(z).stages[i]
    }
    return pos
  }
  function play() {
    if (hand.armed) hand.disengage()
    if (t >= 1 && !playing) t = 0
    state(!playing)
    draw()
  }
  function go(value, running = false) {
    if (hand.armed) hand.disengage()
    t = value
    state(running)
    draw()
  }
  if (viewer) {
    const wake = () => {
      if (playing && fx.ctx?.state !== 'running') fx.unlock()
    }
    for (const event of ['pointerdown', 'keydown', 'touchend'])
      window.addEventListener(event, wake, { passive: true })
    viewer.onHide = () => fx.silence()
    viewer.onTime = (dt) => {
      if (playing && !document.querySelector('dialog[open]')) {
        t += (dt * rate) / 10
        if (t >= 1 && viewer.tour) {
          t = 1
          state(false)
          queueMicrotask(advance)
        } else if (t >= 1 && !repeat) {
          t = 1
          state(false)
        } else if (t >= 1.035) t = 0
      }
      fx.sync(
        t,
        rate,
        playing && !document.querySelector('dialog[open]'),
        viewer.camera,
        z === 13 || z === 60 ? viewer.model?.labOptions?.()?.induction?.settings : undefined,
      )
      return draw()
    }
    viewer.onPlay = play
  }
  return {
    play,
    get phase() {
      return Math.min(t, 1)
    },
    seekPhase(value) {
      go(Math.min(1, Math.max(0, value)))
    },
    refreshLanguage() {
      if (!viewer) return
      stages.forEach((button, i) => {
        const label = demo(z).stages[i]
        button.querySelector('span').textContent = label
        button.setAttribute('aria-label', tr('跳到', 'Jump to ') + label)
      })
      panel.querySelector('.ref-button').outerHTML = studyButton(z, icon)
      step.textContent = demo(z).stages[currentStage < 0 ? 0 : currentStage]
      const title = panel.querySelector('#open-dip span')
      if (title) title.textContent = tr('自由浸镀', 'Free immersion')
      hand.refreshLanguage()
      playLabel()
      fx.onChange()
    },
    unlock() {
      fx?.unlock()
    },
    stop() {
      closeDip?.()
      fx?.silence()
      hand?.disengage()
      if (viewer) viewer.playing = playing = false
    },
    start(id, welcome) {
      closeDip?.()
      z = id
      const data = demo(z)
      currentStage = -1
      panel.innerHTML = `<div class="timeline">
        <div class="track-head"><strong data-en="Timeline">${icon('Activity')}实验进程</strong>${studyButton(z, icon)}</div>
        <button id="perform"></button>
        <div class="chapters">${data.stages.map((v, i) => `<button data-stage="${i}" aria-label="${tr('跳到', 'Jump to ')}${v}"><i></i><small>0${i + 1}</small><span>${v}</span>${icon('ChevronRight')}</button>`).join('')}</div>
        <div class="transport">
         <div class="track"><b id="stage-name"></b><output id="elapsed" for="scrub"></output><small> / 10 s</small></div>
         <input id="scrub" type="range" aria-label="拖动查看实验进度" data-en="Scrub timeline" min="0" max="1000" step="1" value="0">
         <div class="media">
          <button id="play"></button>
          <button id="restart" aria-label="从头重播" data-en="Restart" title="从头重播">${icon('RotateCcw')}</button>
          <button id="repeat" aria-pressed="${repeat}" aria-label="循环播放" data-en="Loop" title="循环播放">${icon('Repeat')}</button>
          <div class="listening">
          <button id="sound" aria-label="实验音效"></button>
          <label class="volume" data-en="Volume">音量<input id="loudness" type="range" min="0" max="100" value="64" aria-label="实验音量" data-en="Experiment volume"></label>
          </div>
          <button id="speed" title="切换播放速度" aria-label="切换播放速度" data-en="Playback speed">${rate}×</button>
         </div>
        </div>
       </div>`
      translateControls(panel)
      const get = (s) => panel.querySelector(s)
      range = get('#scrub')
      playButton = get('#play')
      clock = get('#elapsed')
      step = get('#stage-name')
      stages = [...panel.querySelectorAll('[data-stage]')]
      if (!viewer) {
        panel.innerHTML = ''
        return
      }
      const sound = get('#sound'),
        vol = get('#loudness'),
        action = get('#perform')
      hand.bind(viewer.model, z, action)
      action.onclick = () => (hand.armed ? play() : arm())
      if (z === 119) {
        const free = document.createElement('button')
        free.id = 'open-dip'
        free.innerHTML =
          icon('SlidersHorizontal') +
          '<span>' +
          tr('自由浸镀', 'Free immersion') +
          '</span>' +
          icon('ArrowUpRight')
        action.after(free)
        free.onclick = () => {
          const armed = hand.armed
          state(false)
          hand.disengage()
          closeDip = openDip(viewer, fx, icon, () => {
            closeDip = null
            if (armed) hand.reset()
            draw()
            viewer.dirty = true
            free.focus({ preventScroll: true })
          })
        }
      }
      fx.onChange = () => {
        const on = fx.enabled
        sound.setAttribute('aria-pressed', on)
        sound.innerHTML = icon(on ? 'Volume2' : 'VolumeX')
        sound.title = fx.failed
          ? tr('声音不可用', 'Sound unavailable')
          : on
            ? tr('关闭音效', 'Mute sound')
            : tr('开启音效', 'Enable sound')
        sound.setAttribute('aria-label', sound.title)
        vol.value = on ? Math.round(fx.volume * 100) : 0
      }
      fx.onChange()
      sound.onclick = () => fx.set(!fx.enabled)
      vol.oninput = () => fx.set(+vol.value > 0, +vol.value / 100 || fx.volume)
      stages.forEach(
        (btn, i) =>
          (btn.onclick = () =>
            go(
              ({
                34: [0.04, 0.43, 0.755],
                35: [0, 0.105, 0.95],
                46: [0.181, 0.55, 0.81],
                49: [0.065, 0.325, 0.98],
                60: [0.09, 0.513, 0.961],
                13: [0.03, 0.225, 0.719],
                52: [0.025, 0.419, 0.925],
                75: [0.05, 0.405, 0.71],
                73: [0.13, 0.47, 0.585],
              }[z] ?? [0.03, Math.min(0.71, peak(z)), 0.886])[i],
            )),
      )
      range.oninput = () => go(Number(range.value) / 1000)
      playButton.onclick = play
      get('#restart').onclick = () => go(0, true)
      get('#repeat').onclick = (e) => {
        repeat = !repeat
        e.currentTarget.setAttribute('aria-pressed', repeat)
      }
      get('#speed').onclick = (e) => {
        const rates = [1, 0.5, 0.25, 2]
        rate = rates[(rates.indexOf(rate) + 1) % rates.length]
        e.currentTarget.textContent = rate + '×'
      }
      if (document.body.classList.contains('tour')) {
        hand.disengage()
        go(0, true)
      } else arm()
    },
  }
}
