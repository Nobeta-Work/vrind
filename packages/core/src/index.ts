export {
  createVrindEditor,
  renderVrindPreview,
} from './legacy-vditor-adapter.js'

export {
  decorateIrCaptions,
  decorateIrCodeBlocks,
  decorateMarkdownContent,
  decorateWysiwygCaptions,
  decorateWysiwygCodeBlocks,
} from './markdown.js'

export { createVrindTableController } from './table-controller.js'

export {
  createVrindMarkdownRuntime,
  decorateCallouts,
  decorateRuntimeMarkdownFeatures,
  decorateTaskLists,
} from './markdown-features.js'
export type { VrindMarkdownRuntimeController } from './markdown-features.js'
export { handleVrindEditorKeydown } from './editor-keyboard.js'
export type { VrindEditorKeyboardOptions } from './editor-keyboard.js'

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
} from './types.js'

export type {
  VrindTableController,
  VrindTableControllerOptions,
} from './table-controller.js'

export { writingBlocks, findBlocks, documentHeadings, codeSamples } from './blocks.js'
export type { VrindBlock } from './blocks.js'
