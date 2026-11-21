/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent
  export default component
}

/**
 * Host preload bridge. The SDK does not type `window.openPenApi`; this
 * declares only the call the plugin uses: following the host's "clear canvas"
 * request (trash button or its shortcut), which reaches each overlay window.
 */
interface Window {
  openPenApi?: {
    onClearCanvasRequested?(cb: () => void): () => void
  }
}
