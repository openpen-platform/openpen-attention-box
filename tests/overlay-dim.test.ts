import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { DEFAULTS, type AttentionBoxSettings } from '../src/settings'

let settings: AttentionBoxSettings = { ...DEFAULTS }

vi.mock('@openpen/module-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@openpen/module-api')>()),
  useModuleContext: () => ({
    getSettings: () => settings,
    onSettingsChange: () => () => {},
  }),
}))

const { boxStore } = await import('../src/runtime')
const { default: AttentionBoxOverlay } = await import('../src/AttentionBoxOverlay.vue')

const LOOK = { color: '#F87171', lineWidth: 3 }
const RECT = { x: 100, y: 80, width: 200, height: 120 }

beforeEach(() => {
  vi.useFakeTimers()
  boxStore.clear()
})
afterEach(() => { vi.useRealTimers() })

describe('AC #5: with dim outside on, the screen outside the box darkens while it is shown', () => {
  it('dims everything except a hole over the box while the box holds', async () => {
    settings = { ...DEFAULTS, dimOutside: true }
    const wrapper = mount(AttentionBoxOverlay)
    boxStore.add(RECT, LOOK, { holdMs: 2000, fadeMs: 1000 })
    await nextTick()

    const dim = wrapper.find('[data-testid="attention-box-dim"]')
    expect(dim.exists()).toBe(true)
    const hole = dim.find('mask rect[fill="black"]')
    expect(hole.attributes()).toMatchObject({ x: '100', y: '80', width: '200', height: '120' })

    vi.advanceTimersByTime(3000) // hold + fade: box gone
    await nextTick()
    expect(wrapper.find('[data-testid="attention-box-dim"]').exists()).toBe(false)
  })

  it('does not dim the screen when dim outside is off', async () => {
    settings = { ...DEFAULTS, dimOutside: false }
    const wrapper = mount(AttentionBoxOverlay)
    boxStore.add(RECT, LOOK, { holdMs: 2000, fadeMs: 1000 })
    await nextTick()

    expect(wrapper.find('[data-testid="attention-box"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="attention-box-dim"]').exists()).toBe(false)
  })
})
