/**
 * Settings of the attention box: defaults, allowed ranges, the colour palette
 * and the clamps every reader applies.
 *
 * Where each setting is edited follows OpenPen's split between the settings
 * page and the control-bar caret panel:
 *   - caret panel (how the box looks and its mode): autoColor, color,
 *     lineWidth, fadeOut, dimOutside
 *   - settings page, Features tab (timing): holdSeconds, fadeSeconds
 * The corner radius is fixed (BOX_RADIUS) and not offered as a setting.
 *
 * The settings schema is deliberately unbounded for numbers (an out-of-range
 * saved value would otherwise fail validation and discard every setting), so
 * ranges are enforced on read, here, in one place.
 */

export interface AttentionBoxSettings {
  /** Give every new box the next colour of the palette. */
  autoColor: boolean
  /** Box colour while autoColor is off. */
  color: string
  /** Border width in CSS pixels. */
  lineWidth: number
  /** true: the box fades out after it is released; false: it stays until cleared. */
  fadeOut: boolean
  /** Dim the screen outside the boxes while they are shown. */
  dimOutside: boolean
  /** Seconds a released box stays fully visible before it fades. */
  holdSeconds: number
  /** Seconds the fade-out takes. */
  fadeSeconds: number
  /** Internal, not shown: palette index the next auto-coloured box takes (shared by all displays). */
  colorIndex: number
  /** Internal, not shown: bumped by "clear all boxes" so every display clears. */
  clearSeq: number
}

/** Palette, in the order auto colour walks through it. */
export const PALETTE = [
  { value: '#F87171', key: 'red' },
  { value: '#FB923C', key: 'orange' },
  { value: '#FBBF24', key: 'amber' },
  { value: '#34D399', key: 'emerald' },
  { value: '#60A5FA', key: 'blue' },
  { value: '#818CF8', key: 'indigo' },
  { value: '#F472B6', key: 'pink' },
] as const

export const LINE_WIDTH_MIN = 1
export const LINE_WIDTH_MAX = 10
export const SECONDS_MIN = 0
export const SECONDS_MAX = 10
export const SECONDS_STEP = 0.5

/** Corner radius of every box, in CSS pixels (not user-adjustable). */
export const BOX_RADIUS = 4

export const DEFAULTS: AttentionBoxSettings = {
  autoColor: true,
  color: '#818CF8',
  lineWidth: 3,
  fadeOut: true,
  dimOutside: false,
  holdSeconds: 2,
  fadeSeconds: 1,
  colorIndex: 0,
  clearSeq: 0,
}

const HEX_RE = /^#[0-9a-fA-F]{6}$/

function clampNumber(value: unknown, min: number, max: number, fallback: number, step: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  const stepped = Math.round(value / step) * step
  return Math.min(max, Math.max(min, stepped))
}

/** Fill gaps with defaults and pull every number into its range. */
export function normalizeSettings(raw: Partial<AttentionBoxSettings> | null | undefined): AttentionBoxSettings {
  const s = raw ?? {}
  return {
    autoColor: typeof s.autoColor === 'boolean' ? s.autoColor : DEFAULTS.autoColor,
    color: typeof s.color === 'string' && HEX_RE.test(s.color) ? s.color : DEFAULTS.color,
    lineWidth: clampNumber(s.lineWidth, LINE_WIDTH_MIN, LINE_WIDTH_MAX, DEFAULTS.lineWidth, 1),
    fadeOut: typeof s.fadeOut === 'boolean' ? s.fadeOut : DEFAULTS.fadeOut,
    dimOutside: typeof s.dimOutside === 'boolean' ? s.dimOutside : DEFAULTS.dimOutside,
    holdSeconds: clampNumber(s.holdSeconds, SECONDS_MIN, SECONDS_MAX, DEFAULTS.holdSeconds, SECONDS_STEP),
    fadeSeconds: clampNumber(s.fadeSeconds, SECONDS_MIN, SECONDS_MAX, DEFAULTS.fadeSeconds, SECONDS_STEP),
    colorIndex: clampNumber(s.colorIndex, 0, PALETTE.length - 1, DEFAULTS.colorIndex, 1),
    clearSeq: typeof s.clearSeq === 'number' && Number.isSafeInteger(s.clearSeq) ? s.clearSeq : DEFAULTS.clearSeq,
  }
}

/** The palette colour after `color` (wraps around; an unknown colour starts at the first). */
export function nextPaletteColor(color: string): string {
  const i = PALETTE.findIndex((p) => p.value.toLowerCase() === color.toLowerCase())
  return PALETTE[(i + 1) % PALETTE.length].value
}
