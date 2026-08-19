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
import {
  createVrindEditor,
  createVrindMarkdownRuntime,
  createVrindTableController,
  decorateIrCaptions,
  decorateIrCodeBlocks,
  decorateMarkdownContent,
  decorateWysiwygCaptions,
  decorateWysiwygCodeBlocks,
  handleVrindEditorKeydown,
  type VrindEditorHandle,
  type VrindMarkdownRuntimeController,
  type VrindEditorMode,
  type VrindEditorPreviewOptions,
  type VrindCounterOptions,
  type VrindIconStyle,
  type VrindOutlineOptions,
  type VrindResizeOptions,
  type VrindTableController,
  type VrindToolbarConfig,
  type VrindToolbarItem,
} from '@nobeta/vrind-core'
import { usePreferredDark } from '../composables/usePreferredDark'

const props = withDefaults(defineProps<{
  modelValue: string
  toolbar?: VrindToolbarItem[]
  uploadImage?: (file: File) => Promise<string | { data: string }>
  onUploadError?: (error: unknown) => void
  height?: string | number
  minHeight?: number
  width?: string | number
  mode?: VrindEditorMode
  placeholder?: string
  disabled?: boolean
  autofocus?: boolean
  isDark?: boolean
  assetBaseUrl?: string
  toolbarOffset?: number
  /** v0.2.2: scroll-fixed toolbar is opt-in; the toolbar scrolls with the page by default. */
  toolbarFixed?: boolean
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
}>(), {
  modelValue: '',
  height: 'auto',
  mode: 'wysiwyg',
  disabled: false,
  autofocus: false,
  assetBaseUrl: '',
  toolbarOffset: 8,
  toolbarFixed: false,
  typewriterMode: false,
  tab: '    ',
  icon: 'ant',
  rtl: false,
  undoDelay: 800,
  linkOpen: true,
  imagePreview: true,
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'ready': [editor: VrindEditorHandle]
  'content-change': [value: string]
  'focus': []
  'blur': []
  'upload-error': [error: unknown]
}>()

const themeDark = usePreferredDark()
const resolvedDark = computed(() => props.isDark ?? themeDark.value)

const editorRef: Ref<HTMLElement | null> = ref(null)
const surfaceRef: Ref<HTMLDivElement | null> = ref(null)
const vditor: Ref<VrindEditorHandle | null> = ref(null)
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
let tableController: VrindTableController | undefined
let markdownRuntime: VrindMarkdownRuntimeController | undefined
let isInternalUpdate = false

const editorMinHeight = computed(() =>
  props.height !== 'auto' ? 'unset' : '720px'
)

const wordCount = computed(() => {
  const raw = vditor.value?.getValue() ?? props.modelValue
  return raw.replace(/\s+/g, '').length
})

function destroyEditor(): void {
  resetToolbarPosition()
  editorCleanup.value?.()
  editorCleanup.value = null
  tableController?.destroy()
  tableController = undefined
  markdownRuntime?.destroy()
  markdownRuntime = undefined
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

  const tableGridToolbar: VrindToolbarItem = {
    name: 'table-grid',
    tip: 'Insert Table',
    icon: '<svg viewBox="0 0 24 24"><path d="M3 3h18v18H3V3Zm2 2v4h4V5H5Zm6 0v4h8V5h-8ZM5 11v8h4v-8H5Zm6 0v8h8v-8h-8Z"/></svg>',
    click: () => { showTableGrid.value = true },
  }
  const defaultToolbar: VrindToolbarItem[] = [
    'headings', 'bold', 'italic', 'strike', 'link', '|',
    'list', 'ordered-list', 'check', 'quote', 'line', 'code', 'inline-code', '|',
    'upload', tableGridToolbar,
    '|', 'undo', 'redo', '|', 'edit-mode', 'both','fullscreen',
  ]
  const toolbar = (props.toolbar ?? defaultToolbar).map((item) =>
    item === 'vrind-table-grid' ? tableGridToolbar : item
  )

  vditor.value = createVrindEditor(editorRef.value, {
    height: props.height,
    minHeight: props.minHeight,
    width: props.width,
    mode: props.mode,
    value: markdown,
    placeholder: props.placeholder,
    autofocus: props.autofocus,
    theme: resolvedDark.value ? 'dark' : 'light',
    assetBaseUrl: props.assetBaseUrl,
    toolbar,
    toolbarConfig: props.toolbarConfig,
    counter: props.counter,
    outline: props.outline,
    resize: props.resize,
    preview: props.preview,
    typewriterMode: props.typewriterMode,
    tab: props.tab,
    icon: props.icon,
    rtl: props.rtl,
    undoDelay: props.undoDelay,
    linkOpen: props.linkOpen,
    imagePreview: props.imagePreview,
    disabled: props.disabled,
    onPreviewParsed: decorateMarkdownContent,
    upload: props.uploadImage
      ? {
          upload: async (file: File) => {
            try {
              const res = await props.uploadImage!(file)
              return typeof res === 'string' ? res : res.data
            } catch (error) {
              props.onUploadError?.(error)
              emit('upload-error', error)
              throw error
            }
          },
        }
      : undefined,
    onInput: (value: string) => {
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
    onFocus: () => emit('focus'),
    onBlur: () => emit('blur'),
    onReady: (editor) => {
      nextTick(() => {
        bindEditorEnhancements()
        syncToolbarPosition()
        scheduleWysiwygDecor()
        scheduleIrDecor()
        emit('ready', editor)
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
    if (handleVrindEditorKeydown(event, {
      editor,
      insertText: (value) => {
        vditor.value?.insertValue(value)
        window.setTimeout(syncEditorContent, 0)
      },
      deleteSelection: () => {
        vditor.value?.deleteValue()
        window.setTimeout(syncEditorContent, 0)
      },
      tab: props.tab,
    })) return
    handlePairKey(event)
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

  tableController?.destroy()
  tableController = createVrindTableController({
    editor,
    overlayRoot: surface,
    onChange: () => window.setTimeout(syncEditorContent, 0),
  })
  markdownRuntime?.destroy()
  markdownRuntime = createVrindMarkdownRuntime(editor)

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
    tableController?.destroy()
    tableController = undefined
    markdownRuntime?.destroy()
    markdownRuntime = undefined
    if (irObs) {
      irObs.disconnect()
      irObs = undefined
    }
  }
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
  return props.toolbarOffset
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
  if (!props.toolbarFixed) {
    resetToolbarPosition()
    return
  }
  if (props.toolbarConfig?.pin) {
    resetToolbarPosition()
    return
  }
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
  editor.setTheme(isDark ? 'dark' : 'light')
})

watch(() => props.disabled, (disabled) => {
  vditor.value?.setDisabled(disabled)
})

watch(() => props.toolbarFixed, () => {
  syncToolbarPosition()
})

watch(
  [
    () => props.height,
    () => props.minHeight,
    () => props.width,
    () => props.mode,
    () => props.placeholder,
    () => props.autofocus,
    () => props.assetBaseUrl,
    () => props.toolbar,
    () => props.toolbarConfig,
    () => props.counter,
    () => props.outline,
    () => props.resize,
    () => props.preview,
    () => props.typewriterMode,
    () => props.tab,
    () => props.icon,
    () => props.rtl,
    () => props.undoDelay,
    () => props.linkOpen,
    () => props.imagePreview,
  ],
  () => {
    if (!contentInitialized) return
    const value = getValue()
    contentInitialized = false
    initEditor(value)
    contentInitialized = true
  },
  { deep: true },
)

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
    class="md-editor vrind-theme"
    :class="{
      'md-editor--toolbar-fixed': toolbarFixed,
      'md-editor--disabled': disabled,
      'vrind-theme--dark': resolvedDark,
    }"
  >
    <div
      ref="editorRef"
      class="md-editor__container"
      :style="{
        minHeight: editorMinHeight,
        '--vrind-editor-min-height': editorMinHeight,
      }"
    ></div>

    <div class="md-editor__footer">
      <div class="md-editor__word-count">{{ wordCount }} chars</div>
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

:deep(.vditor) {
  border: 0;
  overflow: visible;
}

:deep(.vditor-toolbar) {
  position: relative;
}

/* 工具栏悬浮：超出编辑器范围时固定在页面顶部 */
:deep(.vditor-toolbar--page-fixed) {
  position: fixed;
  z-index: 400;
  box-sizing: border-box;
  transition:
    box-shadow 0.2s ease,
    opacity 0.2s ease;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.12);
}

.md-editor--toolbar-fixed :deep(.vditor-content) {
  margin-top: var(--editor-toolbar-height, 36px);
}

:deep(.vditor-content) {
  min-height: var(--vrind-editor-min-height);
  overflow: visible;
}

:deep(.vditor-ir),
:deep(.vditor-sv),
:deep(.vditor-wysiwyg) {
  min-height: var(--vrind-editor-min-height);
  overflow: visible;
}

:deep(.vditor-reset) {
  min-height: var(--vrind-editor-min-height);
}

:deep(.heading-folded)::after {
  content: ' ...';
  color: var(--accent-color);
}
</style>
