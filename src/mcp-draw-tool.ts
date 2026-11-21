/**
 * MCP tool `draw` (listed to agents as `openpen.attention-box__draw`): frames
 * an area of the screen with an attention box, the same box a drag with the
 * tool makes, then lets it fade.
 *
 * Position and size arrive in screenshot pixels; both corners go through
 * `ctx.toCanvas` so the box lands where the agent saw the area. The handler
 * runs in the target display's overlay window, so the box joins that window's
 * box store and its overlay draws it.
 */
import { defineMcpTool, z } from '@openpen/module-api'
import type { BoxStore, ColorCycle } from './box-store'
import { lookFor } from './attention-box-tool'
import type { AttentionBoxSettings } from './settings'

export interface AttentionBoxDrawToolOptions {
  store: BoxStore
  settings: () => AttentionBoxSettings
  colors: ColorCycle
}

/** Longest hold an agent may ask for, in seconds. */
export const MCP_HOLD_MAX = 60

const inputSchema = z.object({
  x: z.number().min(0).describe('Left edge of the box in screenshot pixels of the display, from the left edge of the screenshot.'),
  y: z.number().min(0).describe('Top edge of the box in screenshot pixels of the display, from the top edge of the screenshot.'),
  width: z.number().positive().describe('Width of the box in screenshot pixels.'),
  height: z.number().positive().describe('Height of the box in screenshot pixels.'),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional()
    .describe('Border colour as #rrggbb. Omit to use the colour the user would get from the tool now.'),
  holdSeconds: z
    .number()
    .min(0)
    .max(MCP_HOLD_MAX)
    .optional()
    .describe(`Seconds the box stays fully visible before it fades, 0 to ${MCP_HOLD_MAX}. Omit to follow the user's setting, which may keep the box on screen until cleared.`),
})

const DESCRIPTION =
  'Draws one rectangular attention box: a coloured frame around an area of the screen that stays for a moment and then fades away on its own. ' +
  'Suits pointing the audience at one area during a walkthrough or presentation, such as a button, a table row or a paragraph, without leaving a mark behind. ' +
  'Draws the outline only, never fills the area; corners are slightly rounded; one box per call. The box is not an annotation: it is not listed and cannot be deleted by id; the canvas undo does not remove it, but the user can remove it like a hand-drawn box, with the remove-last-box or clear-all-boxes shortcut. ' +
  'Position and size are in pixels of the display screenshot, origin at its top-left corner. color is #rrggbb and holdSeconds sets how long the box stays before fading; when either is left out, the user\'s settings for the tool apply. Border width, fade time and dimming outside the box follow the user\'s settings.'

export function createAttentionBoxDrawTool(opts: AttentionBoxDrawToolOptions) {
  return defineMcpTool({
    name: 'draw',
    title: 'mcp.drawTitle',
    description: DESCRIPTION,
    inputSchema,
    annotations: { readOnly: false, destructive: false, idempotent: false, openWorld: false },
    handler(args, ctx) {
      const s = opts.settings()
      const a = ctx.toCanvas({ x: args.x, y: args.y })
      const b = ctx.toCanvas({ x: args.x + args.width, y: args.y + args.height })
      const rect = {
        x: Math.min(a.x, b.x),
        y: Math.min(a.y, b.y),
        width: Math.abs(b.x - a.x),
        height: Math.abs(b.y - a.y),
      }
      const look = args.color
        ? { color: args.color, lineWidth: s.lineWidth }
        : lookFor(s, opts.colors)
      if (!args.color && s.autoColor) opts.colors.advance()

      const holdSeconds = args.holdSeconds ?? (s.fadeOut ? s.holdSeconds : null)
      const timing = holdSeconds === null ? null : { holdMs: holdSeconds * 1000, fadeMs: s.fadeSeconds * 1000 }
      opts.store.add(rect, look, timing)

      return {
        color: look.color,
        holdSeconds,
        fadeSeconds: holdSeconds === null ? null : s.fadeSeconds,
        displayId: ctx.displayId,
      }
    },
  })
}

/** Usage guide returned by `openpen__get_guide({ plugin: '@openpen/attention-box' })`. */
export const ATTENTION_BOX_MCP_GUIDE = [
  'The attention box plugin frames an area of the screen for a few seconds, the same box the user drags out with the Attention Box tool in the control bar.',
  '',
  'Take a screenshot first and read the area off it: x and y are its top-left corner, width and height its size, all in screenshot pixels. Leave a few pixels of margin so the frame does not cover the edge of what it points at.',
  '',
  'Each call draws one box. To walk the audience through several areas, call draw once per area in the order they should look, and wait roughly holdSeconds plus the fade between calls if each box should disappear before the next one appears.',
  '',
  'The box fades by itself, so there is nothing to clean up. When the user has switched the tool to keep boxes and holdSeconds is left out, the box stays until the user clears it; pass holdSeconds to make sure it fades. Boxes are not annotations: openpen__list_annotations does not list them and openpen__delete_annotation cannot remove them. The user removes a box drawn by this tool the same way as one drawn by hand: the remove-last-box shortcut takes the newest box, and clear-all-boxes or clearing the canvas removes every box.',
].join('\n')
