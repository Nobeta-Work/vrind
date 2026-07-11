<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  watch,
  type Ref,
} from 'vue'
import Vditor from 'vditor'
import 'vditor/dist/index.css'
import { decorateMarkdownContent, decorateWysiwygCodeBlocks, decorateIrCodeBlocks, decorateWysiwygCaptions, decorateIrCaptions } from '@/utils/markdown'
import { useTheme } from '@/composables/useTheme'
import zhCN from '@/utils/i18n-zh_CN'

type ToolbarItem = string | { name: string; tip?: string; icon?: string; click?: () => void }

interface TableHoverState {
  visible: boolean
  left: number
  top: number
  cell: HTMLTableCellElement | null
}

const props = withDefaults(defineProps<{
  modelValue: string
  toolbar?: ToolbarItem[]
  uploadImage?: (file: File) => Promise<string | { data: string }>
  onUploadError?: (error: unknown) => void
  height?: string
  mode?: 'wysiwyg' | 'ir' | 'sv'
  placeholder?: string
  disabled?: boolean
  autofocus?: boolean
  isDark?: boolean
}>(), {
  modelValue: '',
  height: 'auto',
  mode: 'wysiwyg',
  disabled: false,
  autofocus: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'ready': [editor: Vditor]
  'content-change': [value: string]
  'focus': []
  'blur': []
  'upload-error': [error: unknown]
}>()

const { isDark: themeDark } = useTheme()
const resolvedDark = computed(() => props.isDark ?? themeDark.value)

const editorRef: Ref<HTMLElement | null> = ref(null)
const surfaceRef: Ref<HTMLDivElement | null> = ref(null)
const vditor: Ref<Vditor | null> = ref(null)
const editorCleanup: Ref<(() => void) | null> = ref(null)
const showTableGrid = ref(false)
const hoverRows = ref(0)
const hoverCols = ref(0)
const toolbarFixed = ref(false)
let contentInitialized = false
let tocTimer: number | undefined
let wysiwygDecoTimer: number | undefined
let irDecoTimer: number | undefined
let irObs: MutationObserver | undefined
let isInternalUpdate = false

const editorMinHeight = computed(() =>
  props.height !== 'auto' ? 'unset' : '720px'
)

const tableHover = ref<TableHoverState>({
  visible: false,
  left: 0,
  top: 0,
  cell: null,
})

const wordCount = computed(() => {
  const raw = vditor.value?.getValue() ?? props.modelValue
  return raw.replace(/\s+/g, '').length
})

const tablePopoverStyle = computed(() => ({
  left: `${tableHover.value.left}px`,
  top: `${tableHover.value.top}px`,
}))

function destroyEditor(): void {
  resetToolbarPosition()
  editorCleanup.value?.()
  editorCleanup.value = null
  if (irObs) {
    irObs.disconnect()
    irObs = undefined
  }
  if (vditor.value) {
    vditor.value.destroy()
    vditor.value = null
  }
}

function initEditor(markdown: string): void {
  if (!editorRef.value) return
  destroyEditor()

  const defaultToolbar: ToolbarItem[] = [
    'headings', 'bold', 'italic', 'strike', 'link', '|',
    'list', 'ordered-list', 'check', 'quote', 'line', 'code', 'inline-code', '|',
    'upload',
    {
      name: 'table-grid',
      tip: 'Insert Table',
      icon: '<svg viewBox="0 0 24 24"><path d="M3 3h18v18H3V3Zm2 2v4h4V5H5Zm6 0v4h8V5h-8ZM5 11v8h4v-8H5Zm6 0v8h8v-8h-8Z"/></svg>',
      click: () => { showTableGrid.value = true },
    },
    '|', 'undo', 'redo', '|', 'edit-mode', 'both','fullscreen',
  ]

  vditor.value = new Vditor(editorRef.value, {
    height: props.height,
    mode: props.mode,
    value: markdown,
    placeholder: props.placeholder,
    lang: 'zh_CN',
    i18n: zhCN as any,
    cdn: '',
    theme: resolvedDark.value ? 'dark' : 'classic',
    toolbarConfig: { pin: false },
    cache: { enable: false },
    toolbar: props.toolbar ?? defaultToolbar,
    preview: {
      mode: 'both',
      theme: {
        current: resolvedDark.value ? 'dark' : 'light',
        path: '/dist/css/content-theme',
      },
      hljs: { style: 'night-owl' },
      parse: decorateMarkdownContent,
    },
    upload: props.uploadImage
      ? {
          accept: 'image/*',
          multiple: false,
          handler: async (files: File[]) => {
            const file = files[0]
            if (!file) return 'No file selected'
            try {
              const res = await props.uploadImage!(file)
              const url = typeof res === 'string' ? res : res.data
              vditor.value?.insertValue(`![${file.name}](${url})`)
              return ''
            } catch (error) {
              props.onUploadError?.(error)
              emit('upload-error', error)
              return 'Upload failed'
            }
          },
        }
      : {},
    input: (value: string) => {
      if (isInternalUpdate) return
      isInternalUpdate = true
      emit('update:modelValue', value)
      scheduleContentChange(value)
      scheduleWysiwygDecor()
      scheduleIrDecor()
      nextTick(() => {
        isInternalUpdate = false
      })
    },
    focus: () => emit('focus'),
    blur: () => emit('blur'),
    after: () => {
      nextTick(() => {
        bindEditorEnhancements()
        syncToolbarPosition()
        scheduleWysiwygDecor()
        scheduleIrDecor()
        if (props.autofocus) {
          vditor.value?.focus()
        }
        emit('ready', vditor.value!)
      })
    },
  })
}

function scheduleContentChange(value: string): void {
  window.clearTimeout(tocTimer)
  tocTimer = window.setTimeout(() => {
    emit('content-change', value)
  }, 180)
}

function scheduleWysiwygDecor(): void {
  window.clearTimeout(wysiwygDecoTimer)
  wysiwygDecoTimer = window.setTimeout(() => {
    decorateWysiwygCodeBlocks(editorRef.value)
    decorateWysiwygCaptions(editorRef.value)
    window.setTimeout(() => {
      decorateWysiwygCodeBlocks(editorRef.value)
      decorateWysiwygCaptions(editorRef.value)
    }, 200)
  }, 100)
}

function scheduleIrDecor(): void {
  window.clearTimeout(irDecoTimer)
  irDecoTimer = window.setTimeout(() => {
    decorateIrCodeBlocks(editorRef.value)
    decorateIrCaptions(editorRef.value)
  }, 100)
}

function collapseWysiwygCodeBlocks(editor: HTMLElement | null): void {
  if (!editor) return

  const sel = window.getSelection()
  if (!sel || sel.rangeCount === 0) return
  const range = sel.getRangeAt(0)
  if (!editor.contains(range.startContainer)) return

  // If cursor is inside a code block's preview or raw code, keep expanded
  const inCodeBlock = !!range.startContainer.parentElement?.closest?.(
    '.vditor-wysiwyg__preview, .vditor-wysiwyg__pre'
  )
  if (inCodeBlock) return

  // Collapse all expanded code blocks by hiding their raw code pre
  editor.querySelectorAll<HTMLElement>(
    '.vditor-wysiwyg__block[data-type="code-block"] pre:first-child'
  ).forEach((rawPre) => {
    if (rawPre.style.display !== 'none') {
      rawPre.style.display = 'none'
    }
  })
}

function bindEditorEnhancements(): void {
  const editor = editorRef.value
  const surface = surfaceRef.value
  if (!editor || !surface) return

  editorCleanup.value?.()

  const keydown = (event: KeyboardEvent) => {
    if (handleTabKey(event)) return
    handlePairKey(event)
  }
  const mousemove = (event: MouseEvent) => { updateTableHover(event) }
  const mouseleave = () => {
    tableHover.value.visible = false
    tableHover.value.cell = null
  }
  const click = (event: MouseEvent) => {
    if ((event.target as HTMLElement | null)?.closest('.vditor-toolbar')) {
      window.setTimeout(syncToolbarPosition, 0)
    }
  }
  const dblclick = (event: MouseEvent) => {
    const heading = (event.target as HTMLElement | null)?.closest(
      'h1, h2, h3, h4, h5, h6'
    ) as HTMLElement | null
    if (heading && editor.contains(heading)) {
      toggleHeadingFold(heading)
    }
  }

  editor.addEventListener('keydown', keydown, true)
  editor.addEventListener('click', click)
  editor.addEventListener('dblclick', dblclick)
  surface.addEventListener('mousemove', mousemove)
  surface.addEventListener('mouseleave', mouseleave)

  // MutationObserver: detect async WYSIWYG / IR code block preview rendering
  if (irObs) irObs.disconnect()
  irObs = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'attributes' && m.attributeName === 'data-render') {
        const el = m.target as HTMLElement
        if (el.getAttribute('data-render') === '1') {
          if (el.classList.contains('vditor-wysiwyg__preview')) {
            decorateWysiwygCodeBlocks(editorRef.value)
          }
          if (el.classList.contains('vditor-ir__preview')) {
            decorateIrCodeBlocks(editorRef.value)
          }
        }
      }
      if (m.type === 'childList') {
        for (const node of m.addedNodes) {
          if (node instanceof HTMLElement) {
            if (node.querySelector('.vditor-wysiwyg__preview')) {
              decorateWysiwygCodeBlocks(editorRef.value)
            }
            if (node.querySelector('.vditor-ir__preview')) {
              decorateIrCodeBlocks(editorRef.value)
            }
          }
        }
      }
    }
  })
  irObs.observe(editor, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-render'] })

  // Collapse WYSIWYG code blocks when clicking or navigating outside them
  // Vditor's own click handler calls showCode() to expand, but has no collapse logic
  const collapseHandler = () => {
    window.setTimeout(() => {
      collapseWysiwygCodeBlocks(editor)
    }, 0)
  }
  editor.addEventListener('mouseup', collapseHandler)
  editor.addEventListener('keyup', collapseHandler)

  editorCleanup.value = () => {
    editor.removeEventListener('keydown', keydown, true)
    editor.removeEventListener('click', click)
    editor.removeEventListener('dblclick', dblclick)
    editor.removeEventListener('mouseup', collapseHandler)
    editor.removeEventListener('keyup', collapseHandler)
    surface.removeEventListener('mousemove', mousemove)
    surface.removeEventListener('mouseleave', mouseleave)
    if (irObs) {
      irObs.disconnect()
      irObs = undefined
    }
  }
}

function handleTabKey(event: KeyboardEvent): boolean {
  if (event.key !== 'Tab' || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) {
    return false
  }

  const selection = window.getSelection()
  if (!selection || selection.rangeCount === 0 || !editorRef.value?.contains(selection.anchorNode)) {
    return false
  }

  event.preventDefault()
  vditor.value?.insertValue('    ')
  window.setTimeout(syncEditorContent, 0)
  return true
}

function handlePairKey(event: KeyboardEvent): void {
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return

  const pairs: Record<string, string> = {
    '(': ')', '[': ']', '{': '}', '`': '`', '$': '$',
  }
  const closing = new Set(Object.values(pairs))
  const selection = window.getSelection()
  if (!selection || selection.rangeCount === 0 || !editorRef.value?.contains(selection.anchorNode)) return

  const range = selection.getRangeAt(0)

  if (closing.has(event.key)) {
    const next = findNextVisibleChar(range)
    if (next && next.char === event.key) {
      event.preventDefault()
      event.stopImmediatePropagation()
      range.setStart(next.node, next.offset + 1)
      range.collapse(true)
      selection.removeAllRanges()
      selection.addRange(range)
      return
    }
  }

  const open = event.key
  if (pairs[open]) {
    event.preventDefault()
    const selected = range.toString()
    const text = `${open}${selected}${pairs[open]}`
    range.deleteContents()
    const node = document.createTextNode(text)
    range.insertNode(node)
    const nextRange = document.createRange()
    const cursorOffset = selected ? text.length : 1
    nextRange.setStart(node, cursorOffset)
    nextRange.collapse(true)
    selection.removeAllRanges()
    selection.addRange(nextRange)
    window.setTimeout(syncEditorContent, 0)
  }
}

interface MatchedChar {
  char: string
  node: Text
  offset: number
}

const ZERO_WIDTH_CODES = new Set<number>([
  0x200B, 0x200C, 0x200D, 0xFEFF, 0x00AD,
])

function isZeroWidth(code: number): boolean {
  return ZERO_WIDTH_CODES.has(code)
}

function findNextVisibleChar(range: Range): MatchedChar | null {
  if (!range.collapsed || !editorRef.value) return null

  const { startContainer, startOffset } = range
  const editor = editorRef.value

  if (startContainer.nodeType === Node.TEXT_NODE) {
    const text = (startContainer as Text).textContent || ''
    for (let i = startOffset; i < text.length; i += 1) {
      if (!isZeroWidth(text.charCodeAt(i))) {
        return { char: text[i]!, node: startContainer as Text, offset: i }
      }
    }
  }

  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT)
  if (startContainer.nodeType === Node.TEXT_NODE) {
    walker.currentNode = startContainer
  } else {
    const child = startContainer.childNodes[startOffset]
    walker.currentNode = child ?? startContainer
  }

  let node = walker.nextNode() as Text | null
  while (node) {
    const text = node.textContent || ''
    for (let i = 0; i < text.length; i += 1) {
      if (!isZeroWidth(text.charCodeAt(i))) {
        return { char: text[i]!, node, offset: i }
      }
    }
    node = walker.nextNode() as Text | null
  }

  return null
}

function syncEditorContent(): void {
  if (vditor.value) {
    isInternalUpdate = true
    const value = vditor.value.getValue()
    emit('update:modelValue', value)
    scheduleContentChange(value)
    nextTick(() => {
      isInternalUpdate = false
    })
  }
}

function updateTableHover(event: MouseEvent): void {
  const surface = surfaceRef.value
  if (!surface) return

  const target = event.target as HTMLElement | null
  if (target?.closest('.md-editor__table-popover')) return

  const cell = target?.closest('td, th') as HTMLTableCellElement | null
  if (!cell || !surface.contains(cell)) {
    tableHover.value.visible = false
    tableHover.value.cell = null
    return
  }

  const cellRect = cell.getBoundingClientRect()
  const surfaceRect = surface.getBoundingClientRect()
  tableHover.value = {
    visible: true,
    cell,
    left: Math.min(surfaceRect.width - 120, Math.max(12, cellRect.right - surfaceRect.left - 92)),
    top: Math.max(12, cellRect.top - surfaceRect.top - 42),
  }
}

function insertCol(): void {
  const cell = tableHover.value.cell
  const row = cell?.parentElement as HTMLTableRowElement | null
  const table = cell?.closest('table')
  if (!cell || !row || !table) return

  const index = Array.from(row.children).indexOf(cell)
  Array.from(table.rows).forEach((tableRow, rowIndex) => {
    const targetCell = tableRow.cells[index]
    targetCell?.insertAdjacentHTML('afterend', rowIndex === 0 ? '<th> </th>' : '<td> </td>')
  })
  syncEditorContent()
}

function insertRow(): void {
  const cell = tableHover.value.cell
  const row = cell?.parentElement as HTMLTableRowElement | null
  if (!cell || !row) return

  const rowHTML = Array.from({ length: row.children.length })
    .map(() => (cell.tagName === 'TH' ? '<th> </th>' : '<td> </td>'))
    .join('')
  row.insertAdjacentHTML('afterend', `<tr>${rowHTML}</tr>`)
  syncEditorContent()
}

function deleteCol(): void {
  const cell = tableHover.value.cell
  const row = cell?.parentElement as HTMLTableRowElement | null
  const table = cell?.closest('table')
  if (!cell || !row || !table) return

  const index = Array.from(row.children).indexOf(cell)
  Array.from(table.rows).forEach((tableRow) => {
    tableRow.cells[index]?.remove()
  })
  syncEditorContent()
}

function deleteRow(): void {
  const cell = tableHover.value.cell
  const row = cell?.parentElement as HTMLTableRowElement | null
  const table = cell?.closest('table')
  if (!cell || !row || !table) return
  if (table.rows.length <= 1) return
  row.remove()
  syncEditorContent()
}

function toggleHeadingFold(heading: HTMLElement): void {
  const level = Number(heading.tagName.substring(1))
  const hidden = heading.dataset.folded !== 'true'
  heading.dataset.folded = String(hidden)
  heading.classList.toggle('heading-folded', hidden)

  let sibling = heading.nextElementSibling as HTMLElement | null
  while (sibling) {
    if (/^H[1-6]$/.test(sibling.tagName) && Number(sibling.tagName.substring(1)) <= level) break
    sibling.style.display = hidden ? 'none' : ''
    sibling = sibling.nextElementSibling as HTMLElement | null
  }
}

function insertCustomTable(rows: number, cols: number): void {
  let markdown = '\n'
  markdown += `| ${Array(cols).fill(' ').join(' | ')} |\n`
  markdown += `| ${Array(cols).fill('---').join(' | ')} |\n`
  for (let index = 1; index < rows; index += 1) {
    markdown += `| ${Array(cols).fill(' ').join(' | ')} |\n`
  }
  markdown += '\n'
  vditor.value?.insertValue(markdown)
  showTableGrid.value = false
  hoverRows.value = 0
  hoverCols.value = 0
  window.setTimeout(syncEditorContent, 0)
}

function getToolbarTopOffset(): number {
  const header = document.querySelector<HTMLElement>('.app-header')
  if (header) {
    const headerBottom = header.getBoundingClientRect().bottom
    // 如果 header 还在视口内，紧贴 header 底部
    if (headerBottom > 0) {
      return headerBottom + 8
    }
  }
  // 降级：使用固定值
  return window.matchMedia('(max-width: 720px)').matches ? 70 : 76
}

function resetToolbarPosition(): void {
  const toolbar = editorRef.value?.querySelector<HTMLElement>('.vditor-toolbar')
  toolbar?.classList.remove('vditor-toolbar--page-fixed')
  toolbar?.style.removeProperty('top')
  toolbar?.style.removeProperty('left')
  toolbar?.style.removeProperty('width')
  surfaceRef.value?.classList.remove('md-editor--toolbar-fixed')
  surfaceRef.value?.style.removeProperty('--editor-toolbar-height')
  toolbarFixed.value = false
}

function syncToolbarPosition(): void {
  const surface = surfaceRef.value
  const editor = editorRef.value
  const toolbar = editor?.querySelector<HTMLElement>('.vditor-toolbar')
  if (!surface || !editor || !toolbar) {
    resetToolbarPosition()
    return
  }
  if (editor.querySelector('.vditor--fullscreen')) {
    resetToolbarPosition()
    return
  }

  const top = getToolbarTopOffset()
  const editorRect = editor.getBoundingClientRect()
  const toolbarHeight = toolbar.offsetHeight || 36

  // Fix toolbar when editor top scrolls past the target offset,
  // but only if there's enough content below to warrant it
  const shouldFix = editorRect.top < top - 2

  // Also check if editor bottom is still visible — unfix otherwise
  const editorBottom = editorRect.bottom
  const viewportHeight = window.innerHeight
  const editorStillVisible = editorBottom > top + toolbarHeight

  if (!shouldFix || !editorStillVisible) {
    resetToolbarPosition()
    return
  }

  toolbar.classList.add('vditor-toolbar--page-fixed')
  surface.classList.add('md-editor--toolbar-fixed')
  surface.style.setProperty('--editor-toolbar-height', `${toolbarHeight}px`)
  toolbar.style.top = `${top}px`
  toolbar.style.left = `${editorRect.left}px`
  toolbar.style.width = `${editorRect.width}px`
  toolbarFixed.value = true
}

function scrollHandler(): void {
  syncToolbarPosition()
}

function resizeHandler(): void {
  syncToolbarPosition()
}

function getEditorElement(): HTMLElement | null {
  return editorRef.value
}

function getValue(): string {
  return vditor.value?.getValue() ?? props.modelValue
}

function insertValue(text: string): void {
  vditor.value?.insertValue(text)
}

function focus(): void {
  vditor.value?.focus()
}

defineExpose({ getEditorElement, getValue, insertValue, focus })

watch(resolvedDark, (isDark) => {
  const editor = vditor.value
  if (!editor) return
  const theme = isDark ? 'dark' : 'classic'
  const contentTheme = isDark ? 'dark' : 'light'
  editor.setTheme(theme, contentTheme, 'night-owl')
})

watch(
  () => props.modelValue,
  (newVal) => {
    if (isInternalUpdate) return
    isInternalUpdate = true
    if (vditor.value && contentInitialized) {
      vditor.value.setValue(newVal)
    }
    nextTick(() => {
      isInternalUpdate = false
    })
  }
)

onMounted(() => {
  contentInitialized = false
  initEditor(props.modelValue)
  contentInitialized = true
  window.addEventListener('scroll', scrollHandler, { passive: true })
  window.addEventListener('resize', resizeHandler)
  nextTick(() => {
    window.scrollTo(0, 0)
    syncToolbarPosition()
  })
})

onUnmounted(() => {
  window.clearTimeout(tocTimer)
  window.clearTimeout(wysiwygDecoTimer)
  window.clearTimeout(irDecoTimer)
  window.removeEventListener('scroll', scrollHandler)
  window.removeEventListener('resize', resizeHandler)
  destroyEditor()
})
</script>

<template>
  <div
    ref="surfaceRef"
    class="md-editor"
    :class="{
      'md-editor--toolbar-fixed': toolbarFixed,
      'md-editor--disabled': disabled,
    }"
  >
    <div ref="editorRef" class="md-editor__container" :style="{ minHeight: editorMinHeight }"></div>

    <div class="md-editor__footer">
      <div class="md-editor__word-count">{{ wordCount }} chars</div>
    </div>

    <div
      v-if="tableHover.visible"
      class="md-editor__table-popover"
      :style="tablePopoverStyle"
    >
      <button type="button" @mousedown.prevent @click="insertCol">+ Col</button>
      <button type="button" @mousedown.prevent @click="insertRow">+ Row</button>
      <button type="button" @mousedown.prevent @click="deleteCol">- Col</button>
      <button type="button" @mousedown.prevent @click="deleteRow">- Row</button>
    </div>

    <!-- 表格插入弹窗 -->
    <div v-if="showTableGrid" class="md-editor__table-grid-overlay" @click.self="showTableGrid = false">
      <div class="md-editor__table-grid-card">
        <h3 class="table-grid-title">Insert Table</h3>
        <div class="table-grid-info">
          {{ hoverRows > 0 ? `${hoverRows} x ${hoverCols}` : 'Select size' }}
        </div>
        <div class="table-grid-cells" @mouseleave="hoverRows = 0; hoverCols = 0">
          <div v-for="row in 10" :key="row" class="grid-row">
            <button
              v-for="col in 10"
              :key="col"
              type="button"
              class="grid-cell"
              :class="{ active: row <= hoverRows && col <= hoverCols }"
              @mouseenter="hoverRows = row; hoverCols = col"
              @click="insertCustomTable(row, col)"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.md-editor {
  position: relative;
  min-width: 0;
}

.md-editor--disabled {
  pointer-events: none;
  opacity: 0.6;
}

.md-editor__footer {
  display: flex;
  justify-content: flex-end;
  padding-top: 12px;
  margin-top: 12px;
  border-top: 1px solid var(--line-color);
}

.md-editor__word-count {
  padding: 7px 12px;
  border: 1px solid var(--line-color);
  background: transparent;
  color: var(--text-secondary);
  font-family: 'Lato', sans-serif;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 1px;
}

.md-editor__table-popover {
  position: absolute;
  z-index: 90;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
  padding: 6px;
  border: 1px solid var(--line-color);
  background: var(--modal-bg);
  backdrop-filter: blur(14px);
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.16);
}

.md-editor__table-popover button {
  border: 1px solid var(--line-color);
  background: var(--bg-primary);
  color: var(--text-primary);
  padding: 5px 8px;
  cursor: pointer;
  font-family: 'Lato', sans-serif;
  font-size: 0.72rem;
  font-weight: 700;
}

.md-editor__table-popover button:hover {
  border-color: var(--accent-color);
  color: var(--accent-color);
}

/* 表格插入弹窗 */
.md-editor__table-grid-overlay {
  position: fixed;
  inset: 0;
  z-index: 999;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.35);
}

.md-editor__table-grid-card {
  background: var(--bg-primary);
  border: 1px solid var(--line-color);
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 20px 48px rgba(0, 0, 0, 0.18);
  display: flex;
  flex-direction: column;
  align-items: center;
}

.table-grid-title {
  margin: 0 0 12px;
  font-size: 1rem;
  color: var(--text-primary);
}

.table-grid-info {
  margin-bottom: 12px;
  color: var(--text-secondary);
  font-family: 'Lato', sans-serif;
  font-size: 0.9rem;
  font-weight: 700;
}

.table-grid-cells {
  border: 1px solid var(--line-color);
  padding: 2px;
}

.grid-row {
  display: flex;
}

.grid-cell {
  width: 22px;
  height: 22px;
  border: 1px solid var(--line-color);
  margin: 1px;
  background: transparent;
  cursor: pointer;
}

.grid-cell.active {
  background: var(--text-primary);
  border-color: var(--text-primary);
}

/* Vditor 样式覆盖 */
:deep(.vditor) {
  border: 0 !important;
  background: transparent !important;
}

:deep(.vditor-toolbar) {
  border-bottom: 1px solid var(--line-color) !important;
  background: var(--bg-primary) !important;
  position: relative;
}

/* 工具栏悬浮：超出编辑器范围时固定在页面顶部 */
:deep(.vditor-toolbar--page-fixed) {
  position: fixed !important;
  z-index: 400 !important;
  box-sizing: border-box;
  transition:
    box-shadow 0.2s ease,
    opacity 0.2s ease;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.12) !important;
}

.md-editor--toolbar-fixed :deep(.vditor-content) {
  margin-top: var(--editor-toolbar-height, 36px);
}

:deep(.vditor-content) {
  background: transparent !important;
  min-height: 680px !important;
  height: auto !important;
  overflow: visible !important;
}

:deep(.vditor-ir),
:deep(.vditor-sv),
:deep(.vditor-wysiwyg) {
  min-height: 680px !important;
  height: auto !important;
  overflow: visible !important;
}

:deep(.vditor-reset) {
  color: var(--text-primary) !important;
  font-family: 'Lato', sans-serif !important;
  font-size: 1.02rem !important;
  line-height: 1.68 !important;
  min-height: 640px !important;
}

:deep(.heading-folded)::after {
  content: ' ...';
  color: var(--accent-color);
}
</style>