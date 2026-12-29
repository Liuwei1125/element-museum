// All five witness clips are silent, edited six-second extracts. Their
// frame centres are shared with the source comparison view in study.js.
import rights from '../witness/rights.js'
import times from '../witness/times.json'
import { align } from '../experiments/timing.js'
import hydrogen from '../witness/1.mp4?url'
import iron from '../witness/26.mp4?url'
import pinning from '../witness/39.mp4?url'
import dots from '../witness/48.mp4?url'
import iodine from '../witness/53.mp4?url'

const clips = {
  1: {
    src: hydrogen,
    synced: true,
    note: [
      '含强光。原片慢镜头重新剪速。对照气球破裂、亮区扩展和余焰。',
      'Bright light. Retimed slow motion of the balloon, expanding glow and fading flame.',
    ],
    frames: [
      [17, '扩展', 'Spread'],
      [102, '余焰', 'Afterglow'],
    ],
  },
  26: {
    src: iron,
    synced: true,
    note: [
      '剪辑约为原片的 1.17 倍速。片头已有亮点，局部发亮的先后和取样位置只作比较。',
      'Edited to about 1.17× source speed. The clip starts with hot spots already visible. Their positions differ from the model.',
    ],
    frames: [
      [17, '局部', 'Local'],
      [118, '蔓延', 'Spread'],
    ],
  },
  39: {
    src: pinning,
    note: [
      '观察磁体与低温超导体间的间隙和雾气。画面不能直接显示材料内部的磁通分布。',
      'Inspect the gap above a cold superconductor and the surrounding mist. Internal flux is not visible.',
    ],
    frames: [
      [17, '间隙', 'Gap'],
      [102, '悬浮', 'Hover'],
    ],
  },
  48: {
    src: dots,
    note: [
      '实拍为 CdTe 量子点生长延时，节选又加速约 2.1 倍。模型比较 CdSe 样品。材料和条件不同，仅比较发光颜色。',
      'Retimed time-lapse of CdTe growth, a further 2.1× speedup. The model compares CdSe samples. Compare colour only.',
    ],
    frames: [
      [17, '前段', 'Earlier'],
      [119, '后段', 'Later'],
    ],
  },
  53: {
    src: iodine,
    note: [
      '剪辑约为原片的 1.33 倍速。只观察容器中的紫色碘蒸气及其分布。镜头无法分辨个别分子或测出凝华通量。',
      'Excerpt at about 1.33× source speed. Look for purple iodine vapour in the vessel. Individual molecules and deposition flux cannot be read from the film.',
    ],
    frames: [
      [17, '蒸气', 'Vapour'],
      [119, '分布', 'Spread'],
    ],
  },
}

export function take151(z) {
  const item = clips[z]
  if (!item) return null
  const { url, artist, lic } = rights[z]
  return {
    ...item,
    url,
    artist,
    z,
    count: times[z].length,
    fps: 24,
    independent: !item.synced,
    terms: 'https://creativecommons.org/licenses/' + lic + '/',
    licence: 'CC ' + lic.replace('/', ' ').toUpperCase(),
    keys: item.synced ? times[z].map((f, i) => [i, align(z, f)]) : null,
  }
}
