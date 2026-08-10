import { describe, expect, it, vi } from 'vitest'

import { handleVrindEditorKeydown } from './editor-keyboard'

const setCaret = (node: Text, offset = node.length) => {
  const range = document.createRange()
  range.setStart(node, offset)
  range.collapse(true)
  const selection = window.getSelection()!
  selection.removeAllRanges()
  selection.addRange(range)
}

const keydown = (key: string, shiftKey = false) => new KeyboardEvent('keydown', {
  key,
  shiftKey,
  bubbles: true,
  cancelable: true,
})

describe('handleVrindEditorKeydown', () => {
  it('inserts the configured Tab only inside code', () => {
    const editor = document.createElement('div')
    editor.innerHTML = '<pre class="vditor-wysiwyg__pre"><code>  value</code></pre><p>body</p>'
    const insertText = vi.fn()
    setCaret(editor.querySelector('code')!.firstChild as Text)

    const event = keydown('Tab')
    expect(handleVrindEditorKeydown(event, { editor, insertText, tab: '  ' })).toBe(true)
    expect(insertText).toHaveBeenCalledWith('  ')
    expect(event.defaultPrevented).toBe(true)

    setCaret(editor.querySelector('p')!.firstChild as Text)
    expect(handleVrindEditorKeydown(keydown('Tab'), { editor, insertText, tab: '  ' })).toBe(false)
  })

  it('inherits leading whitespace when Enter starts a new code line', () => {
    const editor = document.createElement('div')
    editor.innerHTML = '<pre class="vditor-ir__marker--pre"><code>first\n    nested</code></pre>'
    const insertText = vi.fn()
    setCaret(editor.querySelector('code')!.firstChild as Text)

    expect(handleVrindEditorKeydown(keydown('Enter'), { editor, insertText, tab: '    ' })).toBe(true)
    expect(insertText).toHaveBeenCalledWith('\n    ')
  })

  it('detects fenced code in source mode and leaves plain Markdown to Vditor', () => {
    const editor = document.createElement('div')
    editor.innerHTML = '<div class="vditor-sv">```ts\n  value</div>'
    const insertText = vi.fn()
    const text = editor.querySelector('.vditor-sv')!.firstChild as Text
    setCaret(text)

    expect(handleVrindEditorKeydown(keydown('Enter'), { editor, insertText, tab: '\t' })).toBe(true)
    expect(insertText).toHaveBeenCalledWith('\n  ')
  })
})

