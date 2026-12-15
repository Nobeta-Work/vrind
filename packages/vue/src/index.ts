import type { App } from 'vue'

import VrindEditor from './components/VrindEditor.vue'
import VrindPreview from './components/VrindPreview.vue'
import './style.scss'
import './styles/editing.css'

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

export { writingBlocks, findBlocks, documentHeadings, codeSamples } from '@nobeta/vrind-core'
export type { VrindBlock } from '@nobeta/vrind-core'
