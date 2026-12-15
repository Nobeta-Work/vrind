import { afterEach, describe, expect, it, vi } from 'vitest'

import { handleVrindEditorKeydown } from './editor-keyboard'

const setCaret = (node: Text, offset = node.length) => {
  const range = document.createRange()
  range.setStart(node, offset)
  range.collapse(true)
  const selection = window.getSelection()!
  selection.removeAllRanges()
  selection.addRange(range)
}

const setRange = (node: Text, start: number, end: number) => {
  const range = document.createRange()
  range.setStart(node, start)
  range.setEnd(node, end)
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
  afterEach(() => document.body.replaceChildren())
  it('inserts the configured Tab only inside code', () => {
    const editor = document.body.appendChild(document.createElement('div'))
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
    const editor = document.body.appendChild(document.createElement('div'))
    editor.innerHTML = '<pre class="vditor-ir__marker--pre"><code>first\n    nested</code></pre>'
    const insertText = vi.fn()
    setCaret(editor.querySelector('code')!.firstChild as Text)

    expect(handleVrindEditorKeydown(keydown('Enter'), { editor, insertText, tab: '    ' })).toBe(true)
    expect(insertText).toHaveBeenCalledWith('\n    ')
  })

  it('detects fenced code in source mode and leaves plain Markdown to Vditor', () => {
    const editor = document.body.appendChild(document.createElement('div'))
    editor.innerHTML = '<div class="vditor-sv">```ts\n  value</div>'
    const insertText = vi.fn()
    const text = editor.querySelector('.vditor-sv')!.firstChild as Text
    setCaret(text)

    expect(handleVrindEditorKeydown(keydown('Enter'), { editor, insertText, tab: '\t' })).toBe(true)
    expect(insertText).toHaveBeenCalledWith('\n  ')
  })

  it('dedents one unit with shift + tab inside code', () => {
    const editor = document.body.appendChild(document.createElement('div'))
    editor.innerHTML = '<pre class="vditor-wysiwyg__pre"><code>    value</code></pre>'
    const insertText = vi.fn()
    const deleteSelection = vi.fn(() => {
      const selection = window.getSelection()!
      const range = selection.getRangeAt(0)
      range.deleteContents()
    })
    const text = editor.querySelector('code')!.firstChild as Text
    setCaret(text, text.length)

    const event = keydown('Tab', true)
    expect(handleVrindEditorKeydown(event, {
      editor,
      insertText,
      deleteSelection,
      tab: '    ',
    })).toBe(true)
    expect(deleteSelection).toHaveBeenCalledTimes(1)
    expect(event.defaultPrevented).toBe(true)
    expect(text.data).toBe('value')

    const selection = window.getSelection()!
    expect(selection.isCollapsed).toBe(true)
    expect(selection.anchorNode).toBe(text)
    expect(selection.anchorOffset).toBe(text.data.length)
  })

  it('dedents with a tab character and keeps multi-character selections', () => {
    const editor = document.body.appendChild(document.createElement('div'))
    editor.innerHTML = '<pre class="vditor-ir__marker--pre"><code>\tvalue</code></pre>'
    const deleteSelection = vi.fn(() => {
      window.getSelection()!.getRangeAt(0).deleteContents()
    })
    const text = editor.querySelector('code')!.firstChild as Text
    setRange(text, 1, 6)

    const event = keydown('Tab', true)
    expect(handleVrindEditorKeydown(event, {
      editor,
      insertText: vi.fn(),
      deleteSelection,
      tab: '\t',
    })).toBe(true)
    expect(text.data).toBe('value')

    const selection = window.getSelection()!
    expect(selection.isCollapsed).toBe(false)
    expect(selection.anchorOffset).toBe(0)
    expect(selection.focusOffset).toBe(5)
  })

  it('leaves shift + tab alone when the code line has no indentation', () => {
    const editor = document.body.appendChild(document.createElement('div'))
    editor.innerHTML = '<pre class="vditor-wysiwyg__pre"><code>value</code></pre>'
    const text = editor.querySelector('code')!.firstChild as Text
    setCaret(text)

    const event = keydown('Tab', true)
    expect(handleVrindEditorKeydown(event, {
      editor,
      insertText: vi.fn(),
      deleteSelection: vi.fn(),
      tab: '    ',
    })).toBe(false)
    expect(event.defaultPrevented).toBe(false)
  })

  it('clamps dedent to the whitespace available before the caret', () => {
    const editor = document.body.appendChild(document.createElement('div'))
    editor.innerHTML = '<pre class="vditor-wysiwyg__pre"><code>    value</code></pre>'
    const deleteSelection = vi.fn(() => {
      window.getSelection()!.getRangeAt(0).deleteContents()
    })
    const text = editor.querySelector('code')!.firstChild as Text
    // Caret sits inside the leading spaces: only 2 precede it on the line.
    setCaret(text, 2)

    expect(handleVrindEditorKeydown(keydown('Tab', true), {
      editor,
      insertText: vi.fn(),
      deleteSelection,
      tab: '    ',
    })).toBe(true)
    expect(text.data).toBe('  value')
    expect(window.getSelection()!.anchorOffset).toBe(0)
  })
})

