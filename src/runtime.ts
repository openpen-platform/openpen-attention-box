/**
 * Per-window state shared by the tool, the MCP tool, the shortcuts and the
 * overlay: the box store, the auto-colour walk and the live settings.
 *
 * Every OpenPen window loads the plugin, so each window has its own copy, and
 * each display has its own overlay window with its own boxes. Two things must
 * still span all displays, and the plugin settings are the one channel every
 * window hears (onSettingsChange), so both travel through it:
 *   - `colorIndex`: the next auto colour, so boxes drawn on different displays
 *     keep walking the palette instead of each display starting over
 *   - `clearSeq`: bumped by "clear all boxes"; every window clears its boxes
 *     when it sees a new value
 */
import { createBoxStore, type ColorCycle } from './box-store'
import { DEFAULTS, PALETTE, normalizeSettings, type AttentionBoxSettings } from './settings'

export const boxStore = createBoxStore()

type SettingsWriter = (patch: Partial<AttentionBoxSettings>) => Promise<void> | void

let live: AttentionBoxSettings = { ...DEFAULTS }
let writer: SettingsWriter | null = null
/** Last clearSeq this window acted on (or saw at start-up); null before the first settings arrive. */
let seenClearSeq: number | null = null

export const currentSettings = (): AttentionBoxSettings => live

/** Where shared values are written (the module context's updateSettings). */
export function setSettingsWriter(w: SettingsWriter | null): void {
  writer = w
}

/** Take new settings; a new clearSeq from another window clears this window's boxes. */
export function applySettings(raw: Partial<AttentionBoxSettings> | null | undefined): void {
  const next = normalizeSettings(raw)
  if (seenClearSeq !== null && next.clearSeq !== seenClearSeq) boxStore.clear()
  seenClearSeq = next.clearSeq
  live = next
}

/** Clear the boxes on every display. */
export function clearAllBoxes(): void {
  boxStore.clear()
  const clearSeq = live.clearSeq + 1
  seenClearSeq = clearSeq
  live = { ...live, clearSeq }
  void writer?.({ clearSeq })
}

/** Auto-colour walk backed by the shared `colorIndex` setting. */
export const colorCycle: ColorCycle = {
  peek: () => PALETTE[live.colorIndex % PALETTE.length].value,
  advance: () => {
    const colorIndex = (live.colorIndex + 1) % PALETTE.length
    live = { ...live, colorIndex }
    void writer?.({ colorIndex })
  },
}
