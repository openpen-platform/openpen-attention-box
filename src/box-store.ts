/**
 * Attention boxes shown in this window, and their hold → fade → gone timing.
 *
 * Boxes are not strokes: they never enter the canvas stroke store or its
 * undo history. They live here, in one module-scoped store per overlay window
 * (each display has its own overlay window, the same split the host uses for
 * strokes), and `AttentionBoxOverlay.vue` renders them on `canvas.html.overlay`
 * as HTML elements faded with CSS.
 *
 * Lifecycle of a box: `drawing` while the pointer drags it out → `hold` once
 * released (fully visible for `holdMs`) → `fading` (CSS fade over `fadeMs`) →
 * removed. A box released in keep mode goes to `kept` and stays until it is
 * undone or cleared.
 */
import { shallowReactive } from 'vue'
import type { Point } from '@openpen/module-api'
import { PALETTE } from './settings'

export interface BoxRect {
  x: number
  y: number
  width: number
  height: number
}

export type BoxPhase = 'drawing' | 'hold' | 'fading' | 'kept'

export interface BoxLook {
  color: string
  lineWidth: number
}

/** Hold and fade durations; `null` means keep mode (no fade). */
export type BoxTiming = { holdMs: number; fadeMs: number } | null

export interface AttentionBox extends BoxLook {
  id: string
  rect: BoxRect
  phase: BoxPhase
  /** Fade duration, set when the box starts fading. */
  fadeMs: number
}

/** A box smaller than this on both sides is treated as a click, not a drag. */
export const MIN_BOX_SIZE = 4

/**
 * Normalised rectangle between the press point and the current point. With
 * `square`, both sides take the longer drag distance and the square grows
 * from the press point toward the pointer.
 */
export function boxRect(start: Point, end: Point, square: boolean): BoxRect {
  let dx = end.x - start.x
  let dy = end.y - start.y
  if (square) {
    const side = Math.max(Math.abs(dx), Math.abs(dy))
    dx = (dx < 0 ? -1 : 1) * side
    dy = (dy < 0 ? -1 : 1) * side
  }
  return {
    x: Math.min(start.x, start.x + dx),
    y: Math.min(start.y, start.y + dy),
    width: Math.abs(dx),
    height: Math.abs(dy),
  }
}

export interface BoxStore {
  /** Boxes in creation order (newest last). Reactive; do not mutate. */
  readonly boxes: readonly AttentionBox[]
  /** Start dragging a box at `start`; returns its id. */
  begin(start: Point, look: BoxLook): string
  /** Move the dragged corner of box `id`. */
  update(id: string, end: Point, square: boolean): void
  /**
   * Release box `id`. Returns the box, or `null` when the drag was too small
   * to be a box (it is then removed).
   */
  finish(id: string, end: Point, square: boolean, timing: BoxTiming): AttentionBox | null
  /** Add a finished box in one step (used by the MCP tool). */
  add(rect: BoxRect, look: BoxLook, timing: BoxTiming): AttentionBox
  /** Remove the newest box. Returns false when there is none. */
  undoLast(): boolean
  /** Remove every box. */
  clear(): void
}

export function createBoxStore(): BoxStore {
  const boxes = shallowReactive<AttentionBox[]>([])
  const starts = new Map<string, Point>()
  const timers = new Map<string, ReturnType<typeof setTimeout>>()

  const indexOf = (id: string) => boxes.findIndex((b) => b.id === id)

  function replace(id: string, patch: Partial<AttentionBox>): AttentionBox | null {
    const i = indexOf(id)
    if (i < 0) return null
    // A new object per change, so the shallow-reactive array notifies.
    const next = { ...boxes[i], ...patch }
    boxes.splice(i, 1, next)
    return next
  }

  function remove(id: string): void {
    const t = timers.get(id)
    if (t !== undefined) clearTimeout(t)
    timers.delete(id)
    starts.delete(id)
    const i = indexOf(id)
    if (i >= 0) boxes.splice(i, 1)
  }

  function schedule(id: string, timing: BoxTiming): AttentionBox | null {
    if (timing === null) return replace(id, { phase: 'kept' })
    const held = replace(id, { phase: 'hold' })
    timers.set(
      id,
      setTimeout(() => {
        replace(id, { phase: 'fading', fadeMs: timing.fadeMs })
        timers.set(id, setTimeout(() => remove(id), timing.fadeMs))
      }, timing.holdMs),
    )
    return held
  }

  return {
    boxes,

    begin(start, look) {
      const id = crypto.randomUUID()
      starts.set(id, { ...start })
      boxes.push({ id, ...look, rect: boxRect(start, start, false), phase: 'drawing', fadeMs: 0 })
      return id
    },

    update(id, end, square) {
      const start = starts.get(id)
      if (!start) return
      replace(id, { rect: boxRect(start, end, square) })
    },

    finish(id, end, square, timing) {
      const start = starts.get(id)
      if (!start) return null
      starts.delete(id)
      const rect = boxRect(start, end, square)
      if (rect.width < MIN_BOX_SIZE && rect.height < MIN_BOX_SIZE) {
        remove(id)
        return null
      }
      replace(id, { rect })
      return schedule(id, timing)
    },

    add(rect, look, timing) {
      const id = crypto.randomUUID()
      boxes.push({ id, ...look, rect: { ...rect }, phase: 'drawing', fadeMs: 0 })
      return schedule(id, timing)!
    },

    undoLast() {
      const last = boxes[boxes.length - 1]
      if (!last) return false
      remove(last.id)
      return true
    },

    clear() {
      for (const id of [...boxes.map((b) => b.id)]) remove(id)
    },
  }
}

/**
 * Walks the palette for auto colour. `peek` is the colour the next box gets;
 * `advance` moves on once a box has really been made, so a click that made no
 * box does not skip a colour.
 */
export interface ColorCycle {
  peek(): string
  advance(): void
}

export function createColorCycle(): ColorCycle {
  let index = 0
  return {
    peek: () => PALETTE[index % PALETTE.length].value,
    advance: () => { index = (index + 1) % PALETTE.length },
  }
}
