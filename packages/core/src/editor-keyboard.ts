export interface VrindEditorKeyboardOptions {
  editor: HTMLElement
  insertText: (value: string) => void
  /**
   * Deletes the currently selected text through the editor's native API so
   * the edit is undoable. Wired to the editor's `deleteValue` when present.
   */
  deleteSelection?: () => void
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

const indentUnitLength = (tab: string) => (/^ +$/.test(tab) ? tab.length : 2)

const indentRemovalCount = (line: string, tab: string) => {
  if (line.startsWith('\t')) return 1
  const spaces = /^ +/.exec(line)?.[0].length ?? 0
  return Math.min(spaces, indentUnitLength(tab))
}

/**
 * Removes one indentation unit from the caret line inside a code block.
 * Only operates when the leading whitespace lives in the caret's own text
 * node, so surrounding editor markup is never touched.
 */
const dedentCodeLine = (
  event: KeyboardEvent,
  options: VrindEditorKeyboardOptions,
  selection: Selection,
  range: Range,
  beforeCaret: string,
) => {
  const deleteSelection = options.deleteSelection
  if (!deleteSelection) return false

  const container = range.startContainer
  if (!(container instanceof Text)) return false

  const lineStart = Math.max(beforeCaret.lastIndexOf('\n'), beforeCaret.lastIndexOf('\r')) + 1
  const currentLine = beforeCaret.slice(lineStart)
  const removeCount = indentRemovalCount(currentLine, options.tab)
  if (removeCount <= 0) return false

  const startOffset = range.startOffset
  let nodeLineStart = 0
  for (let i = startOffset - 1; i >= 0; i -= 1) {
    const char = container.data[i]
    if (char === '\n' || char === '\r') {
      nodeLineStart = i + 1
      break
    }
  }

  const inNodeLine = container.data.slice(nodeLineStart, startOffset)
  const prefixLength = currentLine.length - inNodeLine.length
  const removeInNode = removeCount - prefixLength
  if (removeInNode <= 0) return false
  if (!/^[ \t]+$/.test(inNodeLine.slice(0, removeInNode))) return false

  const deleteStart = nodeLineStart
  const deleteEnd = nodeLineStart + removeInNode
  const endContainer = range.endContainer
  const endOffset = range.endOffset
  const keepsSelection = !range.collapsed && endContainer === container

  stopEditorKey(event)

  const deleteRange = document.createRange()
  deleteRange.setStart(container, deleteStart)
  deleteRange.setEnd(container, deleteEnd)
  selection.removeAllRanges()
  selection.addRange(deleteRange)
  deleteSelection()

  const caret = document.createRange()
  const caretOffset = startOffset - removeInNode
  caret.setStart(container, caretOffset)
  caret.collapse(true)
  if (keepsSelection) {
    caret.setEnd(container, endOffset - removeInNode)
  }
  selection.removeAllRanges()
  selection.addRange(caret)

  return true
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
    if (event.shiftKey) {
      return dedentCodeLine(event, options, selection, range, beforeCaret)
    }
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

