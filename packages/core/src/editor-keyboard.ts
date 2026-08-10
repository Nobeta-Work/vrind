export interface VrindEditorKeyboardOptions {
  editor: HTMLElement
  insertText: (value: string) => void
  tab: string
}

const CODE_SOURCE_SELECTOR = [
  '.vditor-wysiwyg__pre',
  '.vditor-ir__marker--pre',
].join(', ')

const elementOf = (node: Node | null) => (
  node instanceof HTMLElement ? node : node?.parentElement ?? null
)

const textBeforeCaret = (root: HTMLElement, range: Range) => {
  const prefix = range.cloneRange()
  prefix.selectNodeContents(root)
  prefix.setEnd(range.startContainer, range.startOffset)
  return prefix.toString()
}

const isInsideSourceCode = (anchor: HTMLElement, beforeCaret: string) => {
  if (anchor.closest(CODE_SOURCE_SELECTOR)) return true
  if (!anchor.closest('.vditor-sv')) return false

  const fences = beforeCaret.match(/^\s*(`{3,}|~{3,})[^\r\n]*$/gm) ?? []
  return fences.length % 2 === 1
}

const stopEditorKey = (event: KeyboardEvent) => {
  event.preventDefault()
  event.stopImmediatePropagation()
}

/**
 * Adds code-editor indentation without taking Tab away from Vditor's native
 * list/table behavior. Returns true only when Vrind handled the keystroke.
 */
export const handleVrindEditorKeydown = (
  event: KeyboardEvent,
  options: VrindEditorKeyboardOptions,
) => {
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return false
  if (event.key !== 'Tab' && event.key !== 'Enter') return false
  if (event.key === 'Enter' && event.shiftKey) return false

  const selection = window.getSelection()
  if (!selection || selection.rangeCount === 0 || !options.editor.contains(selection.anchorNode)) {
    return false
  }

  const range = selection.getRangeAt(0)
  const anchor = elementOf(range.startContainer)
  if (!anchor) return false

  const sourceRoot = anchor.closest<HTMLElement>(CODE_SOURCE_SELECTOR) ?? anchor.closest<HTMLElement>('.vditor-sv')
  if (!sourceRoot) return false

  const beforeCaret = textBeforeCaret(sourceRoot, range)
  if (!isInsideSourceCode(anchor, beforeCaret)) return false

  if (event.key === 'Tab') {
    if (event.shiftKey) return false
    stopEditorKey(event)
    options.insertText(options.tab)
    return true
  }

  const currentLine = beforeCaret.slice(Math.max(beforeCaret.lastIndexOf('\n'), beforeCaret.lastIndexOf('\r')) + 1)
  const indentation = currentLine.match(/^[\t ]+/)?.[0] ?? ''
  if (!indentation) return false

  stopEditorKey(event)
  options.insertText(`\n${indentation}`)
  return true
}

