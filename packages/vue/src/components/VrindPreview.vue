<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { decorateMarkdownContent, renderVrindPreview } from '@nobeta/vrind-core'
import { usePreferredDark } from '../composables/usePreferredDark'

const props = withDefaults(defineProps<{
  content: string
  isDark?: boolean
  assetBaseUrl?: string
}>(), {
  content: '',
  assetBaseUrl: '',
})

const emit = defineEmits<{
  ready: []
}>()

const themeDark = usePreferredDark()
const resolvedDark = computed(() => props.isDark ?? themeDark.value)

const previewRef = ref<HTMLDivElement | null>(null)

let renderId = 0
async function renderPreview(): Promise<void> {
  if (!previewRef.value) return

  const target = document.createElement('div')
  const revision = ++renderId
  previewRef.value.replaceChildren(target)
  await renderVrindPreview(target, props.content, {
    assetBaseUrl: props.assetBaseUrl,
    theme: resolvedDark.value ? 'dark' : 'light',
    onRendered: () => {
      nextTick(() => {
        if (!previewRef.value || revision !== renderId) return
        decorateMarkdownContent(target)
        emit('ready')
      })
    },
  })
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
  <div
    ref="previewRef"
    class="md-preview vrind-theme"
    :class="{ 'vrind-theme--dark': resolvedDark }"
  ></div>
</template>

<style scoped>
.md-preview {
  max-width: 860px;
  margin: 0 auto;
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
