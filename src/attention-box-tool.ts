/**
 * The attention box canvas tool (`canvas.tools`): press, drag and release to
 * frame an area. Holding Shift makes the box a square.
 *
 * The tool never paints on the canvas and returns no stroke, so nothing is
 * left in the drawing or its undo history: the box is an HTML element in this
 * window's box store, drawn by `AttentionBoxOverlay.vue`.
 */
import type { Tool } from '@openpen/module-api'
import type { BoxLook, BoxStore, BoxTiming, ColorCycle } from './box-store'
import type { AttentionBoxSettings } from './settings'

export interface AttentionBoxDeps {
  store: BoxStore
  /** The user's current settings (already normalised). */
  settings: () => AttentionBoxSettings
  /** Palette walk for auto colour. */
  colors: ColorCycle
}

/** Colour and width a new box gets under the current settings. */
export function lookFor(s: AttentionBoxSettings, colors: ColorCycle): BoxLook {
  return { color: s.autoColor ? colors.peek() : s.color, lineWidth: s.lineWidth }
}

/** Hold and fade durations under the current settings; `null` in keep mode. */
export function timingFor(s: AttentionBoxSettings): BoxTiming {
  if (!s.fadeOut) return null
  return { holdMs: s.holdSeconds * 1000, fadeMs: s.fadeSeconds * 1000 }
}

export function createAttentionBoxTool(deps: AttentionBoxDeps): Tool {
  let activeId: string | null = null

  return {
    onPointerDown(_canvas, point) {
      activeId = deps.store.begin(point, lookFor(deps.settings(), deps.colors))
    },

    onPointerMove(_canvas, point, modifiers) {
      if (activeId) deps.store.update(activeId, point, !!modifiers?.shiftKey)
    },

    onPointerUp(_canvas, point, modifiers) {
      const id = activeId
      activeId = null
      if (!id) return null
      const s = deps.settings()
      const box = deps.store.finish(id, point, !!modifiers?.shiftKey, timingFor(s))
      if (box && s.autoColor) deps.colors.advance()
      return null
    },
  }
}
