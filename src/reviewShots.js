import { tr } from './i18n/index.js'

// Study camera from the calibration runs. The museum canvas is responsive and can still be
// orbited and magnified. Only the archived curves were measured at the original resolution.
export function shotNotes() {
  return {
    iron: {
      label: tr('铁屑析铜', 'Copper deposition'),
      note: tr(
        '实拍用铁屑，模型用铁片。对照液色与红褐色沉积，另见补充实拍中的铁片提起。原片已延时。',
        'Compare fading blue and red-brown deposits. The time-lapse shows iron filings. See the extra footage for strip withdrawal.',
      ),
      cues: [
        [18, tr('接触', 'Contact')],
        [86, tr('沉积', 'Deposition')],
        [109, tr('液色', 'Solution')],
      ],
    },
    rain1: {
      label: tr('悬浮晶片', 'Suspended flakes'),
      note: tr(
        '对照晶片转向时的亮点。实拍从晶片已出现时开始，未记录最初成核。',
        'Watch for glints as the flakes turn. The crystals are already visible at the start of the clip.',
      ),
    },
    rain2: {
      label: tr('切镜后', 'After the cut'),
      note: tr(
        '原片从 133.35 秒跳到 139 秒。两段分开读数，不能从剪辑处估计沉降速度。',
        'The film jumps from 133.35 to 139 seconds. Read the two takes separately to avoid inferring a settling speed across the cut.',
      ),
    },
    1: {
      label: tr('银包铜丝', 'Silver coating'),
      note: tr(
        '找出铜丝表面最早的细粒，再观察覆盖范围。实拍横置铜丝更亮，占画面更大。',
        'Look for the first grains on the copper wire, then follow their spread. The filmed wire is horizontal, brighter and larger in the frame.',
      ),
      camera: [4, 0.026, 0.1],
    },
    2: {
      label: tr('银枝分叉', 'Branching'),
      note: tr(
        '仅核对枝梢与侧芽形态。原片另有锌置换银，不能把此段接在铜丝后推算生长速度。',
        'Compare tips and side buds only. The original also shows silver on zinc. This take cannot establish growth rates on the copper wire.',
      ),
      camera: [3.67, 0.098, 0.237],
    },
    3: {
      label: tr('锡晶簇', 'Tin clusters'),
      note: tr(
        '观察相邻晶片错开生长的间隙。模拟早期轮廓仍偏暗。',
        'Look for gaps between offset plates. The simulated edges are darker early in this shot.',
      ),
      camera: [3.39, 0, 0.213],
    },
    4: {
      label: tr('错层梳齿', 'Comb edges'),
      note: tr(
        '关注梳齿和断续的边缘。模型中段的分枝更快占满画面。',
        'Inspect the comb-like edges and gaps. Branches in the model fill the frame sooner near the middle of the shot.',
      ),
      camera: [4.14, 0.016, 0.281],
    },
    5: {
      label: tr('下层团聚', 'Aggregation'),
      note: tr(
        '原片是浅底试管，模拟是亮场烧杯。只对照下层团聚和挂壁，不把上层翻卷的另一段录像接入本时间轴。',
        'The pale test tube and backlit beaker differ. Compare lower clumps and wall deposits. Footage of the upper plume belongs to a separate experiment.',
      ),
      camera: [2.35, 0, -0.447],
    },
    '5b': {
      label: tr('近景挂壁', 'Wall deposits'),
      note: tr(
        '654.354 秒原片切到近景，模拟切到杯底仰视，容器和原片试管仍有差异。切镜产生的变化不计入帧间运动。',
        'The film cuts closer at 654.354 s. The model looks up through a beaker, while the film shows a test tube. Motion across this cut is excluded.',
      ),
      camera: [3.71, 0, -0.353, -0.315],
    },
    6: {
      label: tr('铋晶出液', 'Withdrawal'),
      note: tr(
        '观察液面、夹具和出液时的薄膜色。实拍为剪辑过的俯视，模拟为侧视。液下晶体生长是推演。',
        'Follow the surface, tongs and thin-film colours. This edited overhead film informs a side view. Growth under the liquid is inferred.',
      ),
      camera: [1.3, 0, -0.12],
    },
    overhead: {
      label: tr('俯视闪燃', 'Overhead flash'),
      note: tr(
        '先看烟层遮住水面，再看二次增亮和水滴回落。侧视实拍来自另一条影片。两段按各自的动作对齐。',
        'Watch the smoke cover the water, then the second flare and falling drops. The side view is a different film with its own timing.',
      ),
      camera: [1.03, 0, -0.078, Math.PI / 2 - 0.407],
      cues: [
        [81.27, tr('白烟', 'Smoke')],
        [86.563, tr('爆裂 217', 'Burst 217')],
        [86.763, tr('峰值 222', 'Peak 222')],
        [87.003, tr('水幕 228', 'Spray 228')],
        [87.5, tr('回落', 'Fallout')],
      ],
    },
    normal: {
      label: tr('普通曝光', 'Unfiltered'),
      note: tr(
        '观察镁带轮廓何时被白光吞没。早期模拟的白区偏宽。片中有强光，请谨慎播放。',
        'Watch the ribbon disappear in the glare. White areas were broader in the earlier render. Playback includes bright flashes.',
      ),
      camera: [3.28, 0, 0.056],
      cues: [
        [92.72, tr('起燃', 'Ignition')],
        [94.7, tr('白热', 'Glare')],
      ],
    },
    ND10a: {
      label: tr('减光 Ⅰ', 'ND Ⅰ'),
      note: tr(
        '切换到减光视角，观察亮点和脆裂的残留物。剪辑后的两个减光镜头分别起算。',
        'Look for glowing spots and brittle residue through the filter. The two edited filter shots start on separate clocks.',
      ),
      camera: [3.28, 0, 0.056],
      nd: 1,
      cues: [
        [100.4, tr('亮点', 'Hot spot')],
        [106, tr('残留', 'Residue')],
      ],
    },
    ND10b: {
      label: tr('减光 Ⅱ', 'ND Ⅱ'),
      note: tr(
        '第二个减光片段重复展示部分过程。留意前移的发光带及卷起的白色残留。',
        'This filtered take repeats part of the action. Track the advancing luminous edge and the curling white residue.',
      ),
      camera: [3.28, 0, 0.056],
      nd: 1,
      cues: [
        [110, tr('前沿', 'Front')],
        [116, tr('卷边', 'Curl')],
      ],
    },
  }
}
export const externalFilm = (z) => {
  const bos = tr('美丽科学', 'Beauty of Science')
  return {
    12: ['BV1Kx411u7NE', bos],
    19: ['BV1Yx41177si', bos],
    47: ['BV1qx411V7uv', bos],
    50: ['BV1qx411V7uv', bos],
    51: ['BV1ZT421e7wS', tr('H2 元素实验室', 'H2 Element Lab')],
    83: ['BV1nF41147wK', tr('老大南', 'Laodanan')],
  }[z]
}
