export interface ToolbarChoice {
  key: string
  label: string
  note?: string
}

export interface ToolbarGroup {
  label: string
  items: ToolbarChoice[]
}

export interface EditorDemoSettings {
  toolbar: string[]
  editorMode: 'wysiwyg' | 'ir' | 'sv'
  height: 'auto' | '520' | '720'
  placeholder: string
  icon: 'ant' | 'material'
  toolbarPinned: boolean
  toolbarHidden: boolean
  toolbarFixed: boolean
  counterEnabled: boolean
  counterType: 'markdown' | 'text'
  counterMax: number
  outlineEnabled: boolean
  outlinePosition: 'left' | 'right'
  resizeEnabled: boolean
  resizePosition: 'top' | 'bottom'
  previewMode: 'both' | 'editor'
  previewDelay: number
  previewMaxWidth: number
  typewriterMode: boolean
  rtl: boolean
  disabled: boolean
  linkOpen: boolean
  imagePreview: boolean
  tabSize: 'tab' | '2' | '4'
  undoDelay: number
  toolbarOffset: number
}

export const toolbarGroups: ToolbarGroup[] = [
  {
    label: '插入与格式',
    items: [
      { key: 'emoji', label: '表情' },
      { key: 'headings', label: '标题' },
      { key: 'bold', label: '粗体' },
      { key: 'italic', label: '斜体' },
      { key: 'strike', label: '删除线' },
      { key: 'link', label: '链接' },
      { key: 'list', label: '无序列表' },
      { key: 'ordered-list', label: '有序列表' },
      { key: 'check', label: '任务列表' },
      { key: 'outdent', label: '减少缩进' },
      { key: 'indent', label: '增加缩进' },
      { key: 'quote', label: '引用' },
      { key: 'line', label: '分隔线' },
      { key: 'code', label: '代码块' },
      { key: 'inline-code', label: '行内代码' },
      { key: 'insert-before', label: '前插块' },
      { key: 'insert-after', label: '后插块' },
      { key: 'br', label: '换行' },
    ],
  },
  {
    label: '内容能力',
    items: [
      { key: 'upload', label: '图片上传', note: '需上传适配器' },
      { key: 'record', label: '录音' },
      { key: 'table', label: 'Vditor 表格' },
      { key: 'vrind-table-grid', label: 'Vrind 矩阵插表' },
    ],
  },
  {
    label: '编辑与视图',
    items: [
      { key: 'undo', label: '撤销' },
      { key: 'redo', label: '重做' },
      { key: 'fullscreen', label: '全屏' },
      { key: 'edit-mode', label: '编辑模式' },
      { key: 'both', label: '分屏' },
      { key: 'preview', label: '预览' },
      { key: 'outline', label: '大纲' },
    ],
  },
  {
    label: '主题与辅助',
    items: [
      { key: 'content-theme', label: '内容主题' },
      { key: 'code-theme', label: '代码主题' },
      { key: 'export', label: '导出' },
      { key: 'devtools', label: '开发工具' },
      { key: 'info', label: '统计信息' },
      { key: 'help', label: '帮助' },
    ],
  },
]

export const allToolbarKeys = toolbarGroups.flatMap((group) =>
  group.items.map((item) => item.key)
)

export const defaultToolbarKeys = [
  'headings', 'bold', 'italic', 'strike', 'link',
  'list', 'ordered-list', 'check', 'quote', 'line', 'code', 'inline-code',
  'upload', 'vrind-table-grid', 'undo', 'redo', 'edit-mode', 'both', 'fullscreen',
]

export function createDefaultEditorSettings(): EditorDemoSettings {
  return {
    toolbar: [...defaultToolbarKeys],
    editorMode: 'wysiwyg',
    height: 'auto',
    placeholder: '在这里输入 Markdown...',
    icon: 'ant',
    toolbarPinned: false,
    toolbarHidden: false,
    toolbarFixed: false,
    counterEnabled: false,
    counterType: 'markdown',
    counterMax: 10000,
    outlineEnabled: false,
    outlinePosition: 'left',
    resizeEnabled: false,
    resizePosition: 'bottom',
    previewMode: 'both',
    previewDelay: 1000,
    previewMaxWidth: 800,
    typewriterMode: false,
    rtl: false,
    disabled: false,
    linkOpen: true,
    imagePreview: true,
    tabSize: '4',
    undoDelay: 800,
    toolbarOffset: 64,
  }
}
