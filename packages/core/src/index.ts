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
