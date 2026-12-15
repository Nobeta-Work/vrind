export type VrindEditorMode = 'wysiwyg' | 'ir' | 'sv'
export type VrindTheme = 'light' | 'dark'
export type VrindIconStyle = 'ant' | 'material'
export type VrindPreviewMode = 'both' | 'editor'

export interface VrindToolbarConfig {
  hide?: boolean
  pin?: boolean
}

export interface VrindCounterOptions {
  enable: boolean
  max?: number
  type?: 'markdown' | 'text'
}

export interface VrindOutlineOptions {
  enable: boolean
  position: 'left' | 'right'
}

export interface VrindResizeOptions {
  enable: boolean
  position?: 'top' | 'bottom'
}

export interface VrindEditorPreviewOptions {
  mode?: VrindPreviewMode
  delay?: number
  maxWidth?: number
}

export interface VrindToolbarItemConfig {
  name: string
  tip?: string
  icon?: string
  click?: (event?: Event) => void
}

export type VrindToolbarItem = string | VrindToolbarItemConfig

export interface VrindUploadAdapter {
  upload(file: File): Promise<string>
  onError?: (error: unknown) => void
}

export interface VrindEditorOptions {
  value?: string
  height?: string | number
  minHeight?: number
  width?: string | number
  mode?: VrindEditorMode
  placeholder?: string
  autofocus?: boolean
  theme?: VrindTheme
  assetBaseUrl?: string
  toolbar?: VrindToolbarItem[]
  toolbarConfig?: VrindToolbarConfig
  counter?: VrindCounterOptions
  outline?: VrindOutlineOptions
  resize?: VrindResizeOptions
  preview?: VrindEditorPreviewOptions
  typewriterMode?: boolean
  tab?: string
  icon?: VrindIconStyle
  rtl?: boolean
  undoDelay?: number
  linkOpen?: boolean
  imagePreview?: boolean
  disabled?: boolean
  upload?: VrindUploadAdapter
  onInput?: (value: string) => void
  onFocus?: () => void
  onBlur?: () => void
  onReady?: (editor: VrindEditorHandle) => void
  onPreviewParsed?: (element: HTMLElement) => void
}

export interface VrindPreviewOptions {
  theme?: VrindTheme
  assetBaseUrl?: string
  onRendered?: (element: HTMLElement) => void
}

export interface VrindEditorHandle {
  destroy(): void
  getValue(): string
  setValue(markdown: string): void
  insertValue(markdown: string): void
  insertMarkdown(markdown: string): void
  /** Deletes the current selection through the native editor (undoable). */
  deleteValue(): void
  focus(): void
  setTheme(theme: VrindTheme): void
  setDisabled(disabled: boolean): void
}
