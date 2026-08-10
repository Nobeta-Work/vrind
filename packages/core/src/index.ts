export {
  createVrindEditor,
  renderVrindPreview,
} from './legacy-vditor-adapter'

export {
  decorateIrCaptions,
  decorateIrCodeBlocks,
  decorateMarkdownContent,
  decorateWysiwygCaptions,
  decorateWysiwygCodeBlocks,
} from './markdown'

export { createVrindTableController } from './table-controller'

export {
  createVrindMarkdownRuntime,
  decorateCallouts,
  decorateRuntimeMarkdownFeatures,
  decorateTaskLists,
} from './markdown-features'
export type { VrindMarkdownRuntimeController } from './markdown-features'
export { handleVrindEditorKeydown } from './editor-keyboard'
export type { VrindEditorKeyboardOptions } from './editor-keyboard'

export type {
  VrindEditorHandle,
  VrindEditorPreviewOptions,
  VrindEditorMode,
  VrindEditorOptions,
  VrindCounterOptions,
  VrindIconStyle,
  VrindOutlineOptions,
  VrindPreviewMode,
  VrindPreviewOptions,
  VrindResizeOptions,
  VrindTheme,
  VrindToolbarConfig,
  VrindToolbarItem,
  VrindToolbarItemConfig,
  VrindUploadAdapter,
} from './types'

export type {
  VrindTableController,
  VrindTableControllerOptions,
} from './table-controller'
