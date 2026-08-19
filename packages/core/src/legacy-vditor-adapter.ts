import Vditor from 'vditor'

import zhCN from './i18n-zh_CN'
import type {
  VrindEditorHandle,
  VrindEditorOptions,
  VrindPreviewOptions,
  VrindTheme,
} from './types'

interface NativeEditor {
  destroy(): void
  getValue(): string
  setValue(markdown: string): void
  insertValue(markdown: string): void
  deleteValue(): void
  focus(): void
  disabled(): void
  enable(): void
  setTheme(
    theme: 'dark' | 'classic',
    contentTheme?: string,
    codeTheme?: string,
    contentThemePath?: string,
  ): void
}

type NativeEditorOptions = NonNullable<ConstructorParameters<typeof Vditor>[1]>
type NativePreviewOptions = NonNullable<Parameters<typeof Vditor.preview>[2]>

const normalizeBaseUrl = (value?: string): string => (value ?? '').replace(/\/$/, '')

const contentThemePath = (baseUrl: string): string => `${baseUrl}/dist/css/content-theme`

class LegacyVditorHandle implements VrindEditorHandle {
  private ready = false
  private cachedValue: string
  private pendingValue: string | undefined
  private readonly pendingInsertions: string[] = []
  private pendingFocus = false
  private pendingTheme: VrindTheme | undefined
  private pendingDisabled: boolean | undefined

  constructor(
    private readonly native: NativeEditor,
    private readonly assetBaseUrl: string,
    initialValue: string,
  ) {
    this.cachedValue = initialValue
  }

  markReady(): void {
    if (this.ready) return
    this.ready = true

    if (this.pendingValue !== undefined) {
      this.native.setValue(this.pendingValue)
      this.pendingValue = undefined
    }
    this.pendingInsertions.splice(0).forEach((markdown) => {
      this.native.insertValue(markdown)
    })
    if (this.pendingTheme) {
      this.applyTheme(this.pendingTheme)
      this.pendingTheme = undefined
    }
    if (this.pendingFocus) {
      this.native.focus()
      this.pendingFocus = false
    }
    if (this.pendingDisabled !== undefined) {
      this.applyDisabled(this.pendingDisabled)
      this.pendingDisabled = undefined
    }
  }

  updateCachedValue(markdown: string): void {
    this.cachedValue = markdown
  }

  destroy(): void {
    this.native.destroy()
  }

  getValue(): string {
    if (!this.ready) return this.cachedValue
    this.cachedValue = this.native.getValue()
    return this.cachedValue
  }

  setValue(markdown: string): void {
    this.cachedValue = markdown
    if (this.ready) {
      this.native.setValue(markdown)
    } else {
      this.pendingValue = markdown
    }
  }

  insertValue(markdown: string): void {
    if (this.ready) {
      this.native.insertValue(markdown)
    } else {
      this.pendingInsertions.push(markdown)
    }
  }

  deleteValue(): void {
    // Selection-based deletion is only meaningful once the editor is live.
    if (this.ready) {
      this.native.deleteValue()
    }
  }

  focus(): void {
    if (this.ready) {
      this.native.focus()
    } else {
      this.pendingFocus = true
    }
  }

  setTheme(theme: VrindTheme): void {
    if (!this.ready) {
      this.pendingTheme = theme
      return
    }
    this.applyTheme(theme)
  }

  setDisabled(disabled: boolean): void {
    if (!this.ready) {
      this.pendingDisabled = disabled
      return
    }
    this.applyDisabled(disabled)
  }

  private applyDisabled(disabled: boolean): void {
    if (disabled) this.native.disabled()
    else this.native.enable()
  }

  private applyTheme(theme: VrindTheme): void {
    this.native.setTheme(
      theme === 'dark' ? 'dark' : 'classic',
      theme,
      'night-owl',
      contentThemePath(this.assetBaseUrl),
    )
  }
}

/**
 * Transitional bridge while the Vditor 3.11.2 fork is moved into Vrind Core.
 * No Vditor implementation type crosses this module's public boundary.
 */
export function createVrindEditor(
  element: HTMLElement,
  options: VrindEditorOptions = {},
): VrindEditorHandle {
  const assetBaseUrl = normalizeBaseUrl(options.assetBaseUrl)
  const theme = options.theme ?? 'light'
  let publicHandle: LegacyVditorHandle | undefined
  let nativeReady = false

  const nativeOptions: NativeEditorOptions = {
    height: options.height ?? 'auto',
    ...(options.minHeight === undefined ? {} : { minHeight: options.minHeight }),
    width: options.width ?? 'auto',
    mode: options.mode ?? 'wysiwyg',
    value: options.value ?? '',
    placeholder: options.placeholder ?? '',
    lang: 'zh_CN',
    i18n: zhCN as NativeEditorOptions['i18n'],
    cdn: assetBaseUrl,
    theme: theme === 'dark' ? 'dark' : 'classic',
    toolbarConfig: options.toolbarConfig ?? { pin: false },
    cache: { enable: false },
    ...(options.toolbar ? { toolbar: options.toolbar } : {}),
    counter: options.counter ?? { enable: false, type: 'markdown' },
    outline: options.outline ?? { enable: false, position: 'left' },
    resize: options.resize ?? { enable: false, position: 'bottom' },
    typewriterMode: options.typewriterMode ?? false,
    ...(options.tab === undefined ? {} : { tab: options.tab }),
    icon: options.icon ?? 'ant',
    rtl: options.rtl ?? false,
    undoDelay: options.undoDelay ?? 800,
    link: { isOpen: options.linkOpen ?? true },
    image: { isPreview: options.imagePreview ?? true },
    preview: {
      mode: options.preview?.mode ?? 'both',
      delay: options.preview?.delay ?? 1000,
      maxWidth: options.preview?.maxWidth ?? 800,
      markdown: { mark: true },
      theme: {
        current: theme,
        path: contentThemePath(assetBaseUrl),
      },
      hljs: { style: 'night-owl' },
      parse: options.onPreviewParsed,
    },
    upload: options.upload
      ? {
          accept: 'image/*',
          multiple: false,
          handler: async (files: File[]) => {
            const file = files[0]
            if (!file) return 'No file selected'
            try {
              const url = await options.upload!.upload(file)
              publicHandle?.insertValue(`![${file.name}](${url})`)
              return ''
            } catch (error) {
              options.upload!.onError?.(error)
              return 'Upload failed'
            }
          },
        }
      : {},
    input: (value: string) => {
      publicHandle?.updateCachedValue(value)
      options.onInput?.(value)
    },
    focus: options.onFocus,
    blur: options.onBlur,
    after: () => {
      nativeReady = true
      if (!publicHandle) return
      publicHandle.markReady()
      publicHandle.setDisabled(options.disabled ?? false)
      if (options.autofocus) publicHandle.focus()
      options.onReady?.(publicHandle)
    },
  }

  const native = new Vditor(element, nativeOptions) as NativeEditor
  publicHandle = new LegacyVditorHandle(native, assetBaseUrl, options.value ?? '')
  if (nativeReady) {
    publicHandle.markReady()
    publicHandle.setDisabled(options.disabled ?? false)
    if (options.autofocus) publicHandle.focus()
    options.onReady?.(publicHandle)
  }
  return publicHandle
}

export async function renderVrindPreview(
  element: HTMLDivElement,
  markdown: string,
  options: VrindPreviewOptions = {},
): Promise<void> {
  const assetBaseUrl = normalizeBaseUrl(options.assetBaseUrl)
  const theme = options.theme ?? 'light'
  const nativeOptions: NativePreviewOptions = {
    lang: 'zh_CN',
    i18n: zhCN as NativePreviewOptions['i18n'],
    cdn: assetBaseUrl,
    mode: theme,
    theme: {
      current: theme,
      path: contentThemePath(assetBaseUrl),
    },
    hljs: { style: 'night-owl' },
    markdown: { mark: true },
    anchor: 0,
    after: () => options.onRendered?.(element),
  }

  await Vditor.preview(element, markdown, nativeOptions)
}
