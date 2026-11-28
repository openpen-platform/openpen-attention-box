/**
 * @openpen/attention-box — drag out a coloured frame that holds for a moment,
 * then fades on its own. Made to steer the audience's eyes during a recording
 * or presentation without leaving anything to clean up.
 *
 * Contributes:
 *   - The `attention-box` tool to `canvas.tools`. It returns no stroke and
 *     never paints the canvas; boxes live in a per-window store (runtime.ts).
 *   - An HTML overlay (`canvas.html.overlay`) that draws the boxes and the
 *     optional dim layer, fading them with CSS.
 *   - A control-bar button with a caret panel (`ui.control-bar`) for how the
 *     box looks and its mode, and a settings page section
 *     (`ui.settings.panels`) for hold and fade seconds.
 *   - Shortcuts (`system.shortcuts`): undo the last box, clear all boxes,
 *     switch to the next border colour.
 *   - The MCP tool `draw` (`openpen.attention-box__draw` for agents).
 */
import { defineModule, z } from '@openpen/module-api'
export { MODULE_ID } from './module-id'
import { MODULE_ID, TOOL_ID } from './module-id'
import { createAttentionBoxTool } from './attention-box-tool'
import { ATTENTION_BOX_MCP_GUIDE, createAttentionBoxDrawTool } from './mcp-draw-tool'
import { applySettings, boxStore, clearAllBoxes, colorCycle, currentSettings, setSettingsWriter } from './runtime'
import { DEFAULTS, nextPaletteColor, type AttentionBoxSettings } from './settings'
import AttentionBoxOverlay from './AttentionBoxOverlay.vue'
import AttentionBoxToolButton from './AttentionBoxToolButton.vue'
import AttentionBoxSettingsPanel from './AttentionBoxSettingsPanel.vue'
import en from './locales/en.json'
import zhHant from './locales/zh-Hant.json'
import zhHans from './locales/zh-Hans.json'
import ja from './locales/ja.json'
import type { ModuleSetupContext } from '@openpen/module-api'

// Numbers are unbounded on purpose: an out-of-range saved value is clamped on
// read (settings.ts) instead of failing validation and discarding every setting.
const settingsSchema = z.object({
  autoColor: z.boolean().default(DEFAULTS.autoColor),
  color: z.string().default(DEFAULTS.color),
  lineWidth: z.number().default(DEFAULTS.lineWidth),
  fadeOut: z.boolean().default(DEFAULTS.fadeOut),
  dimOutside: z.boolean().default(DEFAULTS.dimOutside),
  holdSeconds: z.number().default(DEFAULTS.holdSeconds),
  fadeSeconds: z.number().default(DEFAULTS.fadeSeconds),
  // Internal, shared by all displays through settings (see runtime.ts).
  colorIndex: z.number().default(DEFAULTS.colorIndex),
  clearSeq: z.number().default(DEFAULTS.clearSeq),
})

const LABEL = { en: 'Attention Box', 'zh-Hant': '圈選框', 'zh-Hans': '圈选框', ja: '注目枠' }

// Crosshair with a dark outline so it reads on any background.
const CURSOR = {
  svg:
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke-linecap="round">' +
    '<path d="M12 3v7M12 14v7M3 12h7M14 12h7" stroke="#0f172a" stroke-width="4"/>' +
    '<path d="M12 3v7M12 14v7M3 12h7M14 12h7" stroke="#ffffff" stroke-width="2"/>' +
    '</svg>',
  hotspot: { x: 12, y: 12 },
  fallback: 'crosshair',
}

// Shortcut handlers take no context, so setup() hands it over.
let activeCtx: ModuleSetupContext | null = null

/** Next palette colour as the fixed colour; turns auto colour off so it takes effect. */
function switchToNextColor(): void {
  if (!activeCtx) return
  const s = currentSettings()
  void activeCtx.updateSettings<AttentionBoxSettings>({ color: nextPaletteColor(s.color), autoColor: false })
}

const deps = { store: boxStore, settings: currentSettings, colors: colorCycle }

export default defineModule({
  id: MODULE_ID,
  version: '1.0.2',
  settingsSchema,
  mcpGuide: ATTENTION_BOX_MCP_GUIDE,

  setup(ctx) {
    activeCtx = ctx
    setSettingsWriter((patch) => ctx.updateSettings<AttentionBoxSettings>(patch))
    applySettings(ctx.getSettings<AttentionBoxSettings>())
    ctx.onDispose(ctx.onSettingsChange<AttentionBoxSettings>(applySettings))
    ctx.onDispose(() => {
      if (activeCtx === ctx) activeCtx = null
      setSettingsWriter(null)
      boxStore.clear()
    })
  },

  contributes: {
    tools: [
      {
        id: TOOL_ID,
        label: LABEL,
        ...createAttentionBoxTool(deps),
      },
    ],
    cursors: [{ id: TOOL_ID, cursor: CURSOR }],
    htmlOverlays: [{ id: 'attention-box', component: AttentionBoxOverlay }],
    controlBar: [
      {
        id: 'attention-box',
        component: AttentionBoxToolButton,
        defaultGroup: 'tools',
        groupHint: { separator: 'auto' },
      },
    ],
    settingsPanels: [
      {
        id: 'attention-box-settings',
        label: LABEL,
        component: AttentionBoxSettingsPanel,
      },
    ],
    // Drawing scope: the keys are taken from other apps only while drawing
    // mode is on. Removing the last box acts on the active display, like the
    // host's own undo; clearing all boxes reaches every display.
    shortcuts: [
      {
        id: 'undo-last-box',
        keys: 'CommandOrControl+Alt+Z',
        scope: 'drawing',
        label: {
          en: 'Remove last attention box',
          'zh-Hant': '移除最後一個圈選框',
          'zh-Hans': '移除最后一个圈选框',
          ja: '最後の注目枠を消す',
        },
        userCustomizable: true,
        handler: () => { boxStore.undoLast() },
      },
      {
        id: 'clear-boxes',
        keys: 'CommandOrControl+Alt+X',
        scope: 'drawing',
        label: {
          en: 'Clear all attention boxes',
          'zh-Hant': '清除全部圈選框',
          'zh-Hans': '清除全部圈选框',
          ja: '注目枠をすべて消す',
        },
        userCustomizable: true,
        handler: clearAllBoxes,
      },
      {
        id: 'next-color',
        keys: 'CommandOrControl+Alt+C',
        scope: 'drawing',
        label: {
          en: 'Next attention box colour',
          'zh-Hant': '圈選框換下一個顏色',
          'zh-Hans': '圈选框换下一个颜色',
          ja: '注目枠の色を次へ',
        },
        userCustomizable: true,
        handler: switchToNextColor,
      },
    ],
    mcpTools: [createAttentionBoxDrawTool(deps)],
    locales: {
      en,
      'zh-Hant': zhHant,
      'zh-Hans': zhHans,
      ja,
    },
  },
})
