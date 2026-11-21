<script setup lang="ts">
/*
 * Settings page section (Features tab → Attention Box): the timing rules,
 * hold seconds and fade seconds. How the box looks and its mode are in the
 * control-bar caret panel instead, so no option appears in both places.
 *
 * Rows copy the host's own settings rows (label + hint on the left, slider and
 * value on the right) with the settings window's CSS variables.
 */
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useModuleContext } from '@openpen/module-api'
import { AppSlider } from '@openpen/module-api/uikit'
import { MODULE_ID } from './module-id'
import {
  DEFAULTS,
  SECONDS_MAX,
  SECONDS_MIN,
  SECONDS_STEP,
  normalizeSettings,
  type AttentionBoxSettings,
} from './settings'

const ctx = useModuleContext(MODULE_ID)

const holdSeconds = ref(DEFAULTS.holdSeconds)
const fadeSeconds = ref(DEFAULTS.fadeSeconds)
let unsub: (() => void) | null = null

function apply(raw: AttentionBoxSettings) {
  const s = normalizeSettings(raw)
  holdSeconds.value = s.holdSeconds
  fadeSeconds.value = s.fadeSeconds
}

onMounted(() => {
  apply(ctx.getSettings<AttentionBoxSettings>())
  unsub = ctx.onSettingsChange<AttentionBoxSettings>(apply)
})
onUnmounted(() => unsub?.())

const rows = computed(() => [
  {
    key: 'holdSeconds' as const,
    label: ctx.t('settings.holdSeconds'),
    sub: ctx.t('settings.holdSecondsSub'),
    value: holdSeconds.value,
  },
  {
    key: 'fadeSeconds' as const,
    label: ctx.t('settings.fadeSeconds'),
    sub: ctx.t('settings.fadeSecondsSub'),
    value: fadeSeconds.value,
  },
])

function secondsText(n: number) {
  return ctx.t('settings.seconds', { n })
}

async function save(key: 'holdSeconds' | 'fadeSeconds', value: number) {
  if (key === 'holdSeconds') holdSeconds.value = value
  else fadeSeconds.value = value
  await ctx.updateSettings<AttentionBoxSettings>({ [key]: value })
}
</script>

<template>
  <div class="ab-settings" data-testid="attention-box-settings">
    <div v-for="row in rows" :key="row.key" class="ab-row" :data-testid="`attention-box-settings-${row.key}`">
      <div>
        <div class="ab-row-label">{{ row.label }}</div>
        <div class="ab-row-sub">{{ row.sub }}</div>
      </div>
      <div class="ab-row-ctl">
        <AppSlider
          :model-value="row.value"
          :min="SECONDS_MIN"
          :max="SECONDS_MAX"
          :step="SECONDS_STEP"
          :ariaLabel="row.label"
          :value-label="secondsText(row.value)"
          width="80px"
          track-height="8px"
          track-radius="4px"
          thumb-width="24px"
          thumb-height="16px"
          thumb-radius="8px"
          @update:model-value="(v: number) => save(row.key, v)"
        />
        <span class="ab-row-val">{{ secondsText(row.value) }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Same row look as the host's built-in settings sections (e.g. line width). */
.ab-settings {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ab-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border-radius: 8px;
  background: var(--row-bg);
  border: 1px solid var(--border);
  gap: 12px;
}

.ab-row-label {
  font-size: 13.5px;
  font-weight: 500;
}

.ab-row-sub {
  font-size: 11.5px;
  color: var(--text-muted);
  margin-top: 2px;
}

.ab-row-ctl {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.ab-row-val {
  font-size: 12px;
  color: var(--text-muted);
  min-width: 20px;
  text-align: right;
  white-space: nowrap;
}
</style>
