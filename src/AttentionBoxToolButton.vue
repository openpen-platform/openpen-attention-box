<script setup lang="ts">
/*
 * AttentionBoxToolButton — control-bar button for the attention box tool,
 * with a caret that opens the options panel.
 *
 * Same pattern as the host's shape and eraser buttons: the main button picks
 * the tool; the caret opens an AppPopover with two columns side by side, how
 * the box looks on the left (auto colour, border colour, border width) and
 * what happens after release on the right (fade out after release, dim
 * outside). Timing (hold and fade seconds) is on the settings page instead.
 *
 * Values are saved to the plugin settings, so they carry over to the next
 * launch and every window follows them through onSettingsChange.
 */
import { computed, inject, onMounted, onUnmounted, ref, watch } from 'vue'
import { ACTIVE_TOOL_KEY, MODAL_MANAGER_KEY, SNAP_EDGE_KEY, activateTool, useModuleContext } from '@openpen/module-api'
import {
  AppButtonDropdown,
  AppPopoverPanel,
  AppPopoverRow,
  AppSlider,
  AppSwatchPicker,
  AppToggle,
} from '@openpen/module-api/uikit'
import { MODULE_ID, TOOL_ID } from './module-id'
import {
  DEFAULTS,
  LINE_WIDTH_MAX,
  LINE_WIDTH_MIN,
  PALETTE,
  normalizeSettings,
  type AttentionBoxSettings,
} from './settings'

const POPOVER_ID = 'openpen-attention-box-options'

const ctx = useModuleContext(MODULE_ID)
const label = computed(() => ctx.t('tool'))
const optionsLabel = computed(() => ctx.t('options.label'))
const autoColorLabel = computed(() => ctx.t('options.autoColor'))
const colorLabel = computed(() => ctx.t('options.color'))
const lineWidthLabel = computed(() => ctx.t('options.lineWidth'))
const fadeOutLabel = computed(() => ctx.t('options.fadeOut'))
const dimOutsideLabel = computed(() => ctx.t('options.dimOutside'))
const swatches = computed(() =>
  PALETTE.map((p) => ({ value: p.value, label: ctx.t(`colors.${p.key}`), testid: `attention-box-swatch-${p.key}` })),
)

const activeTool = inject(ACTIVE_TOOL_KEY, ref(''))
const isActive = computed(() => activeTool.value === TOOL_ID)

const snapEdge = inject(SNAP_EDGE_KEY, undefined)
const modalManager = inject(MODAL_MANAGER_KEY, undefined)
// Anchor coordinates go stale when the bar snaps to another edge.
watch(() => snapEdge?.value, () => { modalManager?.close(POPOVER_ID) })

const s = ref<AttentionBoxSettings>({ ...DEFAULTS })
let unsub: (() => void) | null = null
onMounted(() => {
  s.value = normalizeSettings(ctx.getSettings<AttentionBoxSettings>())
  unsub = ctx.onSettingsChange<AttentionBoxSettings>((next) => { s.value = normalizeSettings(next) })
})
onUnmounted(() => unsub?.())

async function save(patch: Partial<AttentionBoxSettings>) {
  s.value = { ...s.value, ...patch }
  await ctx.updateSettings<AttentionBoxSettings>(patch)
}

function activate() {
  activateTool(TOOL_ID)
}

/** Opening the options also picks the tool, like the host's shape button. */
function activateIfNeeded() {
  if (!isActive.value) activateTool(TOOL_ID)
}
</script>

<template>
  <AppButtonDropdown
    :popover-id="POPOVER_ID"
    popover-placement="auto"
    :active="isActive"
    :main-tooltip="label"
    :main-aria-label="label"
    :caret-aria-label="optionsLabel"
    main-testid="controlbar-attention-box-btn"
    caret-testid="controlbar-attention-box-caret"
    @main-click="activate"
    @caret-click="activateIfNeeded"
  >
    <template #main-content>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M3 7V5a2 2 0 0 1 2-2h2" />
        <path d="M17 3h2a2 2 0 0 1 2 2v2" />
        <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
        <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
      </svg>
    </template>
    <template #popover-content>
      <div class="attention-box-cols" data-testid="attention-box-popover">
        <AppPopoverPanel>
          <AppPopoverRow :label="autoColorLabel">
            <AppToggle
              :model-value="s.autoColor"
              :ariaLabel="autoColorLabel"
              testid="attention-box-auto-color"
              @update:model-value="(v: boolean) => save({ autoColor: v })"
            />
          </AppPopoverRow>
          <AppPopoverRow :label="colorLabel">
            <AppSwatchPicker
              :model-value="s.color"
              :colors="swatches"
              :ariaLabel="colorLabel"
              size="small"
              spacing="small"
              :disabled="s.autoColor"
              testid="attention-box-color"
              @update:model-value="(v: string) => save({ color: v })"
            />
          </AppPopoverRow>
          <AppPopoverRow :label="lineWidthLabel">
            <AppSlider
              :model-value="s.lineWidth"
              :min="LINE_WIDTH_MIN"
              :max="LINE_WIDTH_MAX"
              :step="1"
              :value-label="`${s.lineWidth}px`"
              width="100%"
              :ariaLabel="lineWidthLabel"
              data-testid="attention-box-line-width"
              @update:model-value="(v: number) => save({ lineWidth: v })"
            />
          </AppPopoverRow>
        </AppPopoverPanel>
        <div class="attention-box-cols-sep" aria-hidden="true" />
        <AppPopoverPanel>
          <AppPopoverRow :label="fadeOutLabel">
            <AppToggle
              :model-value="s.fadeOut"
              :ariaLabel="fadeOutLabel"
              testid="attention-box-fade-out"
              @update:model-value="(v: boolean) => save({ fadeOut: v })"
            />
          </AppPopoverRow>
          <AppPopoverRow :label="dimOutsideLabel">
            <AppToggle
              :model-value="s.dimOutside"
              :ariaLabel="dimOutsideLabel"
              testid="attention-box-dim-outside"
              @update:model-value="(v: boolean) => save({ dimOutside: v })"
            />
          </AppPopoverRow>
        </AppPopoverPanel>
      </div>
    </template>
  </AppButtonDropdown>
</template>

<style scoped>
/* Two option panels side by side, split by a 1 px rule. */
.attention-box-cols {
  display: flex;
  align-items: flex-start;
  gap: 16px;
}

.attention-box-cols-sep {
  align-self: stretch;
  width: 1px;
  background: var(--openpen-color-border);
}

</style>
