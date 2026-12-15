import { beforeEach, describe, expect, it, vi } from 'vitest'

const nativeState = vi.hoisted(() => ({
  options: undefined as Record<string, unknown> | undefined,
  getValueCalls: 0,
  value: 'native value',
}))

vi.mock('vditor', () => ({
  default: class MockVditor {
    static preview = vi.fn()

    constructor(_element: HTMLElement, options: Record<string, unknown>) {
      nativeState.options = options
    }

    destroy(): void {}
    getValue(): string {
      nativeState.getValueCalls += 1
      return nativeState.value
    }
    setValue(): void {}
    insertValue(): void {}
    focus(): void {}
    disabled(): void {}
    enable(): void {}
    setTheme(): void {}
  },
}))

import Vditor from 'vditor'
import { createVrindEditor, renderVrindPreview } from './legacy-vditor-adapter'

describe('legacy Vditor adapter', () => {
  beforeEach(() => {
    nativeState.options = undefined
    nativeState.getValueCalls = 0
    nativeState.value = 'native value'
  })

  it('keeps valid nested defaults when optional capabilities are omitted', () => {
    createVrindEditor(document.createElement('div'))

    expect(nativeState.options?.upload).toEqual({})
    expect(nativeState.options?.counter).toEqual({ enable: false, type: 'markdown' })
    expect(nativeState.options?.outline).toEqual({ enable: false, position: 'left' })
    expect(nativeState.options?.resize).toEqual({ enable: false, position: 'bottom' })
    expect(nativeState.options?.preview).toMatchObject({
      mode: 'both',
      delay: 1000,
      maxWidth: 800,
      markdown: { mark: true, sanitize: true },
    })
  })

  it('enables highlighted text in standalone previews', async () => {
    const element = document.createElement('div')

    await renderVrindPreview(element, '==highlighted==')

    expect(Vditor.preview).toHaveBeenCalledWith(
      element,
      '==highlighted==',
      expect.objectContaining({ markdown: { mark: true, sanitize: true } }),
    )
  })

  it('forwards supported editor capability options to Vditor', () => {
    createVrindEditor(document.createElement('div'), {
      toolbarConfig: { hide: true, pin: true },
      counter: { enable: true, max: 120, type: 'text' },
      outline: { enable: true, position: 'right' },
      resize: { enable: true, position: 'top' },
      preview: { mode: 'editor', delay: 250, maxWidth: 640 },
      typewriterMode: true,
      tab: '  ',
      icon: 'material',
      rtl: true,
      undoDelay: 400,
      linkOpen: false,
      imagePreview: false,
    })

    expect(nativeState.options).toMatchObject({
      toolbarConfig: { hide: true, pin: true },
      counter: { enable: true, max: 120, type: 'text' },
      outline: { enable: true, position: 'right' },
      resize: { enable: true, position: 'top' },
      preview: { mode: 'editor', delay: 250, maxWidth: 640 },
      typewriterMode: true,
      tab: '  ',
      icon: 'material',
      rtl: true,
      undoDelay: 400,
      link: { isOpen: false },
      image: { isPreview: false },
    })
  })

  it('returns the cached value until the native editor is ready', () => {
    const editor = createVrindEditor(document.createElement('div'), {
      value: 'initial value',
    })

    expect(editor.getValue()).toBe('initial value')
    expect(nativeState.getValueCalls).toBe(0)

    const after = nativeState.options?.after as (() => void) | undefined
    after?.()

    expect(editor.getValue()).toBe('native value')
    expect(nativeState.getValueCalls).toBe(1)
  })
})
