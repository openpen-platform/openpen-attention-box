import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { StrokeStyle } from '@openpen/module-api'
import { createBoxStore, createColorCycle } from '../src/box-store'
import { createAttentionBoxTool } from '../src/attention-box-tool'
import { DEFAULTS, type AttentionBoxSettings } from '../src/settings'

const STYLE: StrokeStyle = { color: '#000000', lineWidth: 4, lineCap: 'round', lineJoin: 'round' }

/** A canvas context that records every call, to prove the tool never paints. */
function spyCanvas() {
  const calls: string[] = []
  const ctx = new Proxy({} as CanvasRenderingContext2D, {
    get: (_t, prop) => (...args: unknown[]) => { calls.push(String(prop)); return args },
    set: (_t, prop) => { calls.push(`set ${String(prop)}`); return true },
  })
  return { ctx, calls }
}

function setup(overrides: Partial<AttentionBoxSettings> = {}) {
  const store = createBoxStore()
  const settings: AttentionBoxSettings = { ...DEFAULTS, ...overrides }
  const tool = createAttentionBoxTool({ store, settings: () => settings, colors: createColorCycle() })
  const { ctx, calls } = spyCanvas()
  const drag = (x0: number, y0: number, x1: number, y1: number, shiftKey = false) => {
    tool.onPointerDown(ctx, { x: x0, y: y0 }, STYLE)
    tool.onPointerMove(ctx, { x: (x0 + x1) / 2, y: (y0 + y1) / 2 }, { shiftKey })
    return tool.onPointerUp(ctx, { x: x1, y: y1 }, { shiftKey })
  }
  return { store, settings, tool, drag, calls }
}

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

describe('AC #2: a released box holds 2 s, fades within 1 s, and leaves no stroke', () => {
  it('holds for 2 s, fades over the next second and is then gone', () => {
    const { store, drag } = setup()
    drag(100, 100, 300, 200)
    expect(store.boxes).toHaveLength(1)
    expect(store.boxes[0].phase).toBe('hold')

    vi.advanceTimersByTime(1999)
    expect(store.boxes[0].phase).toBe('hold')
    vi.advanceTimersByTime(1)
    expect(store.boxes[0].phase).toBe('fading')
    expect(store.boxes[0].fadeMs).toBe(1000)
    vi.advanceTimersByTime(1000)
    expect(store.boxes).toHaveLength(0)
  })

  it('returns no stroke and never paints on the canvas', () => {
    const { drag, calls } = setup()
    expect(drag(100, 100, 300, 200)).toBeNull()
    expect(calls).toEqual([])
  })
})

describe('AC #3: with auto colour on, three boxes in a row get three different colours', () => {
  it('gives three consecutive boxes pairwise different colours', () => {
    const { store, drag } = setup({ autoColor: true, fadeOut: false })
    drag(0, 0, 50, 50)
    drag(60, 0, 110, 50)
    drag(120, 0, 170, 50)
    const colors = store.boxes.map((b) => b.color)
    expect(colors).toHaveLength(3)
    expect(new Set(colors).size).toBe(3)
  })

  it('uses the fixed colour for every box when auto colour is off', () => {
    const { store, drag } = setup({ autoColor: false, color: '#34D399', fadeOut: false })
    drag(0, 0, 50, 50)
    drag(60, 0, 110, 50)
    drag(120, 0, 170, 50)
    expect(store.boxes.map((b) => b.color)).toEqual(['#34D399', '#34D399', '#34D399'])
  })
})

describe('AC #4: in keep mode boxes do not fade and clear removes them all', () => {
  it('keeps boxes past the hold and fade time, then clear removes every box', () => {
    const { store, drag } = setup({ fadeOut: false })
    drag(0, 0, 50, 50)
    drag(60, 0, 110, 50)
    vi.advanceTimersByTime(60_000)
    expect(store.boxes.map((b) => b.phase)).toEqual(['kept', 'kept'])

    store.clear()
    expect(store.boxes).toHaveLength(0)
  })
})

describe('AC #8: holding Shift drags out a square', () => {
  it('makes a square whose side is the longer drag distance, toward the pointer', () => {
    const { store, drag } = setup()
    drag(200, 200, 260, 120, true) // 60 right, 80 up
    expect(store.boxes[0].rect).toEqual({ x: 200, y: 120, width: 80, height: 80 })
  })

  it('keeps the dragged rectangle without Shift', () => {
    const { store, drag } = setup()
    drag(200, 200, 260, 120, false)
    expect(store.boxes[0].rect).toEqual({ x: 200, y: 120, width: 60, height: 80 })
  })
})

describe('AC #9: undo-last-box removes only the last box', () => {
  it('removes the newest box and leaves the earlier ones', () => {
    const { store, drag } = setup({ fadeOut: false })
    drag(0, 0, 50, 50)
    drag(60, 0, 110, 50)
    drag(120, 0, 170, 50)
    const [first, second] = store.boxes.map((b) => b.id)

    expect(store.undoLast()).toBe(true)
    expect(store.boxes.map((b) => b.id)).toEqual([first, second])
  })

  it('does nothing and reports false when there is no box', () => {
    const { store } = setup()
    expect(store.undoLast()).toBe(false)
    expect(store.boxes).toHaveLength(0)
  })
})
