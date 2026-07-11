<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import Vditor from 'vditor'
import 'vditor/dist/index.css'
import { decorateMarkdownContent } from '@/utils/markdown'
import { useTheme } from '@/composables/useTheme'
import zhCN from '@/utils/i18n-zh_CN'

const props = withDefaults(defineProps<{
  content: string
  isDark?: boolean
}>(), {
  content: '',
})

const emit = defineEmits<{
  ready: []
}>()

const { isDark: themeDark } = useTheme()
const resolvedDark = computed(() => props.isDark ?? themeDark.value)

const previewRef = ref<HTMLDivElement | null>(null)

async function renderPreview(): Promise<void> {
  if (!previewRef.value) return

  previewRef.value.innerHTML = ''
  await Vditor.preview(previewRef.value, props.content, {
    lang: 'zh_CN',
    i18n: zhCN,
    cdn: '',
    mode: resolvedDark.value ? 'dark' : 'light',
    theme: {
      current: resolvedDark.value ? 'dark' : 'light',
      path: '/dist/css/content-theme',
    },
    hljs: { style: resolvedDark.value ? 'dracula' : 'github' },
    anchor: 0,
    after: () => {
      nextTick(() => {
        if (!previewRef.value) return
        decorateMarkdownContent(previewRef.value)
        emit('ready')
      })
    },
  } as any)
}

function getPreviewElement(): HTMLElement | null {
  return previewRef.value
}

defineExpose({ getPreviewElement })

watch(() => props.content, () => {
  renderPreview()
})

watch(resolvedDark, () => {
  renderPreview()
})

onMounted(() => {
  renderPreview()
})
</script>

<template>
  <div ref="previewRef" class="md-preview"></div>
</template>

<style scoped>
.md-preview {
  max-width: 860px;
  margin: 0 auto;
}

:deep(.vditor-reset) {
  color: var(--text-primary) !important;
  font-family: 'Lato', sans-serif !important;
  font-size: 1.05rem !important;
  line-height: 1.78 !important;
}

:deep(.vditor-reset h1),
:deep(.vditor-reset h2),
:deep(.vditor-reset h3),
:deep(.vditor-reset h4),
:deep(.vditor-reset h5),
:deep(.vditor-reset h6) {
  scroll-margin-top: 80px;
}
</style>