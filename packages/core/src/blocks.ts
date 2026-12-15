export interface VrindBlock {
  id: string
  label: string
  hint: string
  markdown: string
}

function code(language: string, text: string) {
  return ['```' + language, text, '```'].join('\n')
}

export const writingBlocks: readonly VrindBlock[] = [
  { id: 'callout', label: '提示块', hint: 'Note / callout', markdown: '> [!NOTE]\n> 写下需要特别注意的内容。' },
  { id: 'warning', label: '注意事项', hint: 'Warning', markdown: '> [!WARNING]\n> 注意事项' },
  { id: 'details', label: '折叠内容', hint: 'HTML / details', markdown: '<details>\n<summary>展开查看</summary>\n<p>补充说明</p>\n</details>' },
  { id: 'html', label: 'HTML 区块', hint: 'div', markdown: '<div>在这里输入内容</div>' },
  { id: 'formula', label: '数学公式', hint: 'KaTeX / math', markdown: '$$\nf(x) = \\sum_{i=1}^{n} x_i\n$$' },
  { id: 'flow', label: '流程图', hint: 'Mermaid', markdown: code('mermaid', 'flowchart LR\n  A[输入] --> B[处理] --> C[输出]') },
  { id: 'sequence', label: '时序图', hint: 'Mermaid', markdown: code('mermaid', 'sequenceDiagram\n  Client->>Server: Request\n  Server-->>Client: Response') },
  { id: 'api', label: '接口说明', hint: 'HTTP / API', markdown: '## 查询详情\n\n`GET` `/items/{id}`\n\n### 请求参数\n\n| 名称 | 类型 | 必填 | 说明 |\n| --- | --- | --- | --- |\n| id | string | 是 | 资源编号 |\n\n### 响应示例\n\n' + code('json', '{\n  "id": "42"\n}') },
  { id: 'json', label: '响应示例', hint: 'JSON', markdown: code('json', '{\n  "data": []\n}') },
  { id: 'sql', label: '查询示例', hint: 'SQL', markdown: code('sql', 'SELECT id, title\nFROM article\nORDER BY id DESC\nLIMIT 10;') },
  { id: 'task', label: '任务清单', hint: 'Task list', markdown: '- [ ] 待完成\n- [x] 已完成' },
  { id: 'table', label: '参数表', hint: 'Table', markdown: '| 参数 | 类型 | 默认值 | 含义 |\n| --- | --- | --- | --- |\n| name | string | — | 名称 |' },
]

export function findBlocks(query: string) {
  const q = query.trim().toLowerCase()
  return writingBlocks.filter(b => [b.label, b.hint, b.id].some(x => x.toLowerCase().includes(q)))
}

export function documentHeadings(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>('h1,h2,h3,h4,h5,h6'))
    .filter(el => !el.closest('pre > code, .vditor-panel, .vditor-ir__preview, .vditor-outline') && el.textContent?.trim())
    .map(el => ({
      element: el, level: Number(el.tagName[1]),
      label: el.innerText?.trim() || el.textContent?.trim() || '',
    }))
}

/** Use only original code nodes. IR and WYSIWYG can keep a second, rendered copy. */
export function codeSamples(root: HTMLElement, headings = documentHeadings(root)) {
  const order = new Map(headings.map((h, i) => [h.element, i]))
  let section = -1
  const result: { element: HTMLElement; section: number; language: string; source: string }[] = []
  for (const el of root.querySelectorAll<HTMLElement>('h1,h2,h3,h4,h5,h6,pre > code')) {
    if (order.has(el)) {
      section = order.get(el)!
      continue
    }
    if (el.tagName !== 'CODE' || el.closest('.vditor-ir__preview,.vditor-wysiwyg__preview,.vditor-panel')) continue
    const source = el.textContent?.trimEnd()
    if (!source) continue
    const language = el.className.match(/(?:^|\s)language-([^\s]+)/)?.[1] || 'text'
    result.push({ element: el, section, language, source })
  }
  return result
}
