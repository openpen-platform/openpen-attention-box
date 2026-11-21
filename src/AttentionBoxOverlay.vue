<script setup lang="ts">
/*
 * AttentionBoxOverlay — draws this window's attention boxes on
 * `canvas.html.overlay`, plus the optional dim layer outside them.
 *
 * Box look: border in the box colour, 4 px corners, and a thin dark outline
 * inside and outside the border so the frame reads on light and dark screens
 * alike. Fading is a CSS animation; the store removes the box when it ends.
 *
 * The dim layer is one SVG rect over the whole screen with a mask hole per
 * box. It shows while any box is on screen and fades together with the boxes
 * once every remaining box is fading.
 *
 * Everything is pointer-events: none (inline, because the host's overlay
 * layer turns pointer events on for its direct children), so the canvas and
 * the apps below keep receiving the mouse.
 */
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useModuleContext } from '@openpen/module-api'
import { MODULE_ID } from './module-id'
import { boxStore } from './runtime'
import { BOX_RADIUS, normalizeSettings, type AttentionBoxSettings } from './settings'

/** Dim colour: slate 900 at 45 %. */
const DIM_FILL = 'rgba(15, 23, 42, 0.45)'

const ctx = useModuleContext(MODULE_ID)
const settings = ref<AttentionBoxSettings>(normalizeSettings(null))

let offSettings: (() => void) | null = null
let offClear: (() => void) | null = null

onMounted(() => {
  settings.value = normalizeSettings(ctx.getSettings<AttentionBoxSettings>())
  offSettings = ctx.onSettingsChange<AttentionBoxSettings>((s) => {
    settings.value = normalizeSettings(s)
  })
  // Clearing the canvas (control-bar trash button or its shortcut) clears the
  // boxes too, kept ones included.
  const api = typeof window === 'undefined' ? undefined : window.openPenApi
  offClear = api?.onClearCanvasRequested?.(() => boxStore.clear()) ?? null
})

onUnmounted(() => {
  offSettings?.()
  offClear?.()
})

const boxes = computed(() => boxStore.boxes)
const showDim = computed(() => settings.value.dimOutside && boxes.value.length > 0)
const dimFading = computed(() => boxes.value.every((b) => b.phase === 'fading'))
const dimFadeMs = computed(() => Math.max(0, ...boxes.value.map((b) => b.fadeMs)))

function boxStyle(b: (typeof boxStore.boxes)[number]) {
  return {
    left: `${b.rect.x}px`,
    top: `${b.rect.y}px`,
    width: `${b.rect.width}px`,
    height: `${b.rect.height}px`,
    border: `${b.lineWidth}px solid ${b.color}`,
    borderRadius: `${BOX_RADIUS}px`,
    animationDuration: b.phase === 'fading' ? `${b.fadeMs}ms` : undefined,
  }
}
</script>

<template>
  <div class="attention-box-layer" style="pointer-events: none" data-testid="attention-box-layer">
    <svg
      v-if="showDim"
      class="attention-box-dim"
      :class="{ 'attention-box-fading': dimFading }"
      :style="{ animationDuration: dimFading ? `${dimFadeMs}ms` : undefined }"
      width="100%"
      height="100%"
      aria-hidden="true"
      data-testid="attention-box-dim"
    >
      <defs>
        <mask id="openpen-attention-box-dim-mask">
          <rect x="0" y="0" width="100%" height="100%" fill="white" />
          <rect
            v-for="b in boxes"
            :key="b.id"
            :x="b.rect.x"
            :y="b.rect.y"
            :width="b.rect.width"
            :height="b.rect.height"
            :rx="BOX_RADIUS"
            fill="black"
          />
        </mask>
      </defs>
      <rect x="0" y="0" width="100%" height="100%" :fill="DIM_FILL" mask="url(#openpen-attention-box-dim-mask)" />
    </svg>
    <div
      v-for="b in boxes"
      :key="b.id"
      class="attention-box"
      :class="{ 'attention-box-fading': b.phase === 'fading' }"
      :style="boxStyle(b)"
      data-testid="attention-box"
      :data-phase="b.phase"
    />
  </div>
</template>

<style scoped>
.attention-box-layer {
  position: fixed;
  inset: 0;
  overflow: hidden;
}

.attention-box-dim {
  position: absolute;
  inset: 0;
}

.attention-box {
  position: absolute;
  box-sizing: border-box;
  box-shadow:
    0 0 0 1px rgba(15, 23, 42, 0.6),
    inset 0 0 0 1px rgba(15, 23, 42, 0.6);
}

.attention-box-fading {
  animation-name: openpen-attention-box-fade;
  animation-timing-function: linear;
  animation-fill-mode: forwards;
}

@keyframes openpen-attention-box-fade {
  from { opacity: 1; }
  to { opacity: 0; }
}
</style>
