// The click sound packs. Each one has a hover, a click and a flip sound, all made from tones
// and noise, so nothing is downloaded.
import { audioNow as now, noise, tone } from './engine'

type ClickPack = { hover: () => void; click: () => void; flip: () => void }

const packs: Record<string, ClickPack> = {
  pop: {
    hover: () => tone({ f: 880, d: 0.04, g: 0.03 }),
    click: () => tone({ f: 520, to: 170, d: 0.11, g: 0.22 }),
    flip: () => {
      noise({ d: 0.24, f: 600, to: 3200, g: 0.1 })
      tone({ f: 160, to: 330, d: 0.22, g: 0.12 })
    },
  },
  wood: {
    hover: () => tone({ f: 640, type: 'triangle', d: 0.025, g: 0.04 }),
    click: () => {
      tone({ f: 230, to: 150, type: 'triangle', d: 0.06, g: 0.3 })
      noise({ d: 0.012, type: 'highpass', f: 2500, g: 0.12 })
    },
    flip: () =>
      [0, 0.09, 0.2].forEach((wait, i) =>
        tone({ f: 200 + i * 45, to: 140, type: 'triangle', d: 0.06, g: 0.26, t: now() + wait }),
      ),
  },
  glass: {
    hover: () => tone({ f: 2640, d: 0.12, g: 0.014 }),
    click: () => {
      tone({ f: 1320, d: 0.5, g: 0.08 })
      tone({ f: 1980, d: 0.35, g: 0.045 })
    },
    flip: () => [1320, 1760, 2640].forEach((f, i) => tone({ f, d: 0.5, g: 0.06, t: now() + i * 0.07 })),
  },
  keys: {
    hover: () => noise({ d: 0.01, f: 4200, g: 0.035 }),
    click: () => {
      noise({ d: 0.028, f: 3200, g: 0.28, q: 2 })
      tone({ f: 130, type: 'square', d: 0.03, g: 0.05 })
    },
    flip: () =>
      [0, 0.06, 0.13].forEach((wait) =>
        noise({ d: 0.025, f: 2800 + Math.random() * 900, g: 0.22, q: 2, t: now() + wait }),
      ),
  },
  bubble: {
    hover: () => tone({ f: 500, to: 720, d: 0.05, g: 0.03 }),
    click: () => tone({ f: 280, to: 920, d: 0.13, g: 0.2 }),
    flip: () => tone({ f: 200, to: 1200, d: 0.26, g: 0.15 }),
  },
  drop: {
    hover: () => tone({ f: 1400, to: 900, d: 0.04, g: 0.03 }),
    click: () => {
      tone({ f: 1300, to: 380, d: 0.09, g: 0.22 })
      tone({ f: 380, to: 700, d: 0.12, g: 0.1, t: now() + 0.09 })
    },
    flip: () =>
      [0, 0.1, 0.22].forEach((wait, i) => tone({ f: 1500 - i * 250, to: 420, d: 0.1, g: 0.18, t: now() + wait })),
  },
  chime: {
    hover: () => tone({ f: 1760, d: 0.3, g: 0.02 }),
    click: () => [880, 1318.5, 1760].forEach((f) => tone({ f, d: 0.9, g: 0.06 })),
    flip: () => [659.3, 880, 1318.5, 1760].forEach((f, i) => tone({ f, d: 0.9, g: 0.06, t: now() + i * 0.08 })),
  },
  arcade: {
    hover: () => tone({ f: 660, type: 'square', d: 0.03, g: 0.02 }),
    click: () => tone({ f: 440, to: 880, type: 'square', d: 0.08, g: 0.07 }),
    flip: () =>
      [330, 440, 660, 880].forEach((f, i) => tone({ f, type: 'square', d: 0.06, g: 0.06, t: now() + i * 0.05 })),
  },
  type: {
    hover: () => noise({ d: 0.008, f: 5000, g: 0.03 }),
    click: () => {
      noise({ d: 0.02, f: 2200, q: 3, g: 0.3 })
      tone({ f: 90, d: 0.04, g: 0.12 })
    },
    flip: () => {
      noise({ d: 0.02, f: 2200, q: 3, g: 0.3 })
      tone({ f: 2093, d: 0.8, g: 0.06, t: now() + 0.12 })
    },
  },
}

// an unknown pack id (say an old saved one) falls back to the first pack
export const clickPack = (id: string): ClickPack => packs[id] ?? packs.pop
