import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { callMcpTool } from '@openpen/module-api/testing'
import { createBoxStore, createColorCycle } from '../src/box-store'
import { createAttentionBoxDrawTool } from '../src/mcp-draw-tool'
import { DEFAULTS, type AttentionBoxSettings } from '../src/settings'

/** Screenshot pixels → canvas points on a 2x display with a 50 px menu bar. */
const toCanvas = (p: { x: number; y: number }) => ({ x: p.x / 2, y: (p.y - 50) / 2 })

function setup(overrides: Partial<AttentionBoxSettings> = {}) {
  const store = createBoxStore()
  const settings: AttentionBoxSettings = { ...DEFAULTS, ...overrides }
  const tool = createAttentionBoxDrawTool({ store, settings: () => settings, colors: createColorCycle() })
  return { store, tool }
}

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

describe('AC #6: an agent draws a box at the given position, colour and hold time', () => {
  it('places the box at the converted corners and fades it after the requested hold', async () => {
    const { store, tool } = setup({ fadeOut: false }) // explicit hold overrides keep mode
    const result = await callMcpTool(
      tool,
      { x: 200, y: 250, width: 400, height: 100, color: '#F472B6', holdSeconds: 3 },
      { toCanvas },
    )

    expect(result.isError).toBeUndefined()
    expect(store.boxes).toHaveLength(1)
    const box = store.boxes[0]
    expect(box.rect).toEqual({ x: 100, y: 100, width: 200, height: 50 })
    expect(box.color).toBe('#F472B6')
    expect(box.phase).toBe('hold')
    expect(result.structuredContent).toMatchObject({ color: '#F472B6', holdSeconds: 3, fadeSeconds: 1 })

    vi.advanceTimersByTime(2999)
    expect(store.boxes[0].phase).toBe('hold')
    vi.advanceTimersByTime(1)
    expect(store.boxes[0].phase).toBe('fading')
    vi.advanceTimersByTime(1000)
    expect(store.boxes).toHaveLength(0)
  })

  it('review follow-up: a box drawn through MCP is removed by remove-last-box, as the description says', async () => {
    const { store, tool } = setup({ fadeOut: false })
    expect(tool.description).toMatch(/remove-last-box/)
    await callMcpTool(tool, { x: 10, y: 60, width: 40, height: 40 }, { toCanvas })
    await callMcpTool(tool, { x: 100, y: 60, width: 40, height: 40 }, { toCanvas })
    const [first] = store.boxes.map((b) => b.id)
    expect(store.undoLast()).toBe(true)
    expect(store.boxes.map((b) => b.id)).toEqual([first])
  })

  it('rejects a colour that is not #rrggbb before drawing anything', async () => {
    const { store, tool } = setup()
    const result = await callMcpTool(tool, { x: 10, y: 60, width: 40, height: 40, color: 'red' }, { toCanvas })
    expect(result.isError).toBe(true)
    expect(store.boxes).toHaveLength(0)
  })
})
