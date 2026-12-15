// Keep Vditor's editable DOM as plain text. Highlight.js is already loaded by
// Vditor. Paint its token ranges without writing spans into the undo buffer.
type Highlighter = {
  getLanguage(name: string): unknown
  highlightAuto(text: string, languages: string[]): { language?: string; relevance: number }
  highlight(text: string, options: { language: string; ignoreIllegals: boolean }): { value: string }
}
const groups: Record<string, string> = {
  keyword: 'keyword', operator: 'keyword', meta: 'keyword', selector: 'keyword',
  string: 'string', regexp: 'string', 'template-variable': 'string',
  number: 'number', literal: 'number', built_in: 'number', variable: 'number',
  title: 'title', type: 'title', name: 'title', 'selector-tag': 'title',
  attr: 'attr', attribute: 'attr', property: 'attr', symbol: 'attr',
  comment: 'comment', quote: 'comment', doctag: 'comment',
}

function textNodes(element: Node) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  const nodes: Text[] = []
  while (walker.nextNode()) nodes.push(walker.currentNode as Text)
  return nodes
}

type Mark = { color: string; range: Range }
function markTokens(nodes: Text[], html: string) {
  const template = document.createElement('template')
  template.innerHTML = html
  const marks: Mark[] = []
  let index = 0, offset = 0
  for (const token of textNodes(template.content)) {
    const kind = token.parentElement?.classList[0]?.replace(/^hljs-/, '') ?? ''
    const color = groups[kind]
    let remaining = token.length
    // Typing or pairing brackets may split a single token across DOM nodes.
    while (remaining && index < nodes.length) {
      const node = nodes[index]!
      const count = Math.min(node.length - offset, remaining)
      if (color && count) {
        const range = document.createRange()
        range.setStart(node, offset)
        range.setEnd(node, offset + count)
        marks.push({ color, range })
      }
      remaining -= count
      offset += count
      if (offset === node.length) { index++; offset = 0 }
    }
  }
  return marks
}

// For an unlabelled fence, sample only a short prefix. Explicit plain text
// and unsupported language names must never be guessed or rewritten.
const commonLanguages = ['typescript', 'java', 'go', 'python', 'cpp', 'bash', 'sql', 'json', 'xml']
function resolveLanguage(hljs: Highlighter, code: HTMLElement, label: string, text: string) {
  if (label !== 'plain text' || /(?:^|\s)language-\S+/.test(code.className)) return label
  const guess = hljs.highlightAuto(text.slice(0, 1500), commonLanguages)
  return guess.relevance >= 2 ? guess.language : undefined
}

const selector = '[data-vrind-code-editor] > code, .sample-code code[data-language]'
export function observeCodeColors(root: HTMLElement) {
  if (!globalThis.CSS?.highlights || typeof Highlight === 'undefined') return () => {}
  const painted = new Map<HTMLElement, { text: string; language: string; nodes: Text[]; marks: Mark[] }>()
  let frame = 0

  function clear(code: HTMLElement) {
    for (const { color, range } of painted.get(code)?.marks ?? []) {
      const name = 'vrind-' + color
      const layer = CSS.highlights.get(name)
      layer?.delete(range)
      if (!layer?.size) CSS.highlights.delete(name)
    }
    painted.delete(code)
  }

  function paint() {
    frame = 0
    const hljs = (window as Window & { hljs?: Highlighter }).hljs
    if (!hljs) return
    for (const code of painted.keys()) {
      if (!root.contains(code) || !code.matches(selector)) clear(code)
    }
    for (const code of root.querySelectorAll<HTMLElement>(selector)) {
      const language = (code.dataset.language ?? code.parentElement?.dataset.mdLanguage ?? '').toLowerCase()
      const text = code.textContent ?? ''
      const nodes = textNodes(code)
      const old = painted.get(code)
      if (old && old.language === language && old.text === text && nodes.length === old.nodes.length
        && nodes.every((n, i) => n === old.nodes[i])) continue
      clear(code)
      if (!text) continue
      const syntax = resolveLanguage(hljs, code, language, text)
      if (!syntax || !hljs.getLanguage(syntax)) {
        painted.set(code, { text, language, nodes, marks: [] })
        continue
      }
      const html = hljs.highlight(text, { language: syntax, ignoreIllegals: true }).value
      const marks = markTokens(nodes, html)
      for (const { color, range } of marks) {
        const name = 'vrind-' + color
        let layer = CSS.highlights.get(name)
        if (!layer) {
          layer = new Highlight()
          CSS.highlights.set(name, layer)
        }
        layer.add(range)
      }
      painted.set(code, { text, language, nodes, marks })
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint)
  }
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData' && !record.target.parentElement?.closest(selector)) continue
      if (record.type === 'attributes' && record.oldValue ===
          (record.target as Element).getAttribute(record.attributeName!)) continue
      schedule()
      break
    }
  })
  observer.observe(root, {
    childList: true, subtree: true, characterData: true,
    attributes: true, attributeOldValue: true, attributeFilter: ['data-md-language', 'data-language', 'data-vrind-code-editor'],
  })
  // The first async highlight of Vditor's preview also triggers the observer.
  schedule()
  return () => {
    observer.disconnect()
    cancelAnimationFrame(frame)
    for (const code of painted.keys()) clear(code)
  }
}
