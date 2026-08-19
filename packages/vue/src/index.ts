import type { App } from 'vue'

import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/400-italic.css'
import '@fontsource/jetbrains-mono/700.css'
import '@fontsource/jetbrains-mono/700-italic.css'
import VrindEditor from './components/VrindEditor.vue'
import VrindPreview from './components/VrindPreview.vue'
import './style.scss'

export { VrindEditor, VrindPreview }
export { usePreferredDark } from './composables/usePreferredDark'

export type {
  VrindEditorHandle,
  VrindEditorPreviewOptions,
  VrindEditorMode,
  VrindCounterOptions,
  VrindIconStyle,
  VrindOutlineOptions,
  VrindPreviewMode,
  VrindResizeOptions,
  VrindTheme,
  VrindToolbarConfig,
  VrindToolbarItem,
  VrindToolbarItemConfig,
  VrindUploadAdapter,
} from '@nobeta/vrind-core'

export default {
  install(app: App): void {
    app.component('VrindEditor', VrindEditor)
    app.component('VrindPreview', VrindPreview)
  },
}
