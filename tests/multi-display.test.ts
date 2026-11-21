/**
 * Review follow-up: each display has its own overlay window, so its own copy of
 * runtime.ts. Two copies are loaded here and joined by a fake settings channel
 * that, like OpenPen's onSettingsChange, delivers every write to every window.
 */
import { describe, expect, it, vi } from 'vitest'
import { createAttentionBoxTool } from '../src/attention-box-tool'
import { DEFAULTS, type AttentionBoxSettings } from '../src/settings'

type Runtime = typeof import('../src/runtime')

async function twoDisplays(overrides: Partial<AttentionBoxSettings> = {}) {
  let stored: AttentionBoxSettings = { ...DEFAULTS, ...overrides }
  const windows: Runtime[] = []
  for (let i = 0; i < 2; i++) {
    vi.resetModules()
    windows.push(await import('../src/runtime'))
  }
  for (const w of windows) {
    w.setSettingsWriter((patch) => {
      stored = { ...stored, ...patch }
      for (const each of windows) each.applySettings(stored)
    })
    w.applySettings(stored)
  }
  const drag = (w: Runtime, x: number) => {
    const tool = createAttentionBoxTool({ store: w.boxStore, settings: w.currentSettings, colors: w.colorCycle })
    const canvas = {} as CanvasRenderingContext2D
    tool.onPointerDown(canvas, { x, y: 0 }, { color: '#000000', lineWidth: 1, lineCap: 'round', lineJoin: 'round' })
    tool.onPointerUp(canvas, { x: x + 50, y: 50 }, {})
  }
  return { windows, drag }
}

describe('review follow-up: auto colour and clear-all span every display', () => {
  it('keeps three boxes drawn across two displays in three different colours', async () => {
    const { windows: [a, b], drag } = await twoDisplays({ autoColor: true, fadeOut: false })
    drag(a, 0)
    drag(b, 100)
    drag(a, 200)
    const colors = [...a.boxStore.boxes, ...b.boxStore.boxes].map((box) => box.color)
    expect(new Set(colors).size).toBe(3)
  })

  it('clears the boxes on both displays when clear-all runs in one window', async () => {
    const { windows: [a, b], drag } = await twoDisplays({ fadeOut: false })
    drag(a, 0)
    drag(b, 100)
    a.clearAllBoxes()
    expect(a.boxStore.boxes).toHaveLength(0)
    expect(b.boxStore.boxes).toHaveLength(0)
  })
})
