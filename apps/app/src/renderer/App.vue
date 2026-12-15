<script setup lang="ts">
import { computed, ref } from 'vue'

const content = ref('# Vrind\n\n开始编写 Markdown。\n')
const currentPath = ref<string>()
const savedContent = ref(content.value)
const isDark = ref(true)
const status = ref('就绪')

const fileName = computed(() => {
  if (!currentPath.value) return 'Untitled.md'
  return currentPath.value.replaceAll('\\', '/').split('/').at(-1) ?? 'Untitled.md'
})
const isDirty = computed(() => content.value !== savedContent.value)

async function openFile(): Promise<void> {
  const result = await window.vrindDesktop.openMarkdown()
  if (result.canceled || result.content === undefined || !result.path) return
  content.value = result.content
  savedContent.value = result.content
  currentPath.value = result.path
  status.value = '已打开'
}

async function saveFile(saveAs = false): Promise<void> {
  const result = await window.vrindDesktop.saveMarkdown({
    path: saveAs ? undefined : currentPath.value,
    content: content.value,
  })
  if (result.canceled || !result.path) return
  currentPath.value = result.path
  savedContent.value = content.value
  status.value = '已保存'
}
</script>

<template>
  <div class="desktop-shell" :class="{ dark: isDark }">
    <header class="desktop-toolbar">
      <div class="document-title">
        <strong>{{ fileName }}</strong>
        <span v-if="isDirty" aria-label="有未保存修改">●</span>
      </div>
      <div class="actions">
        <button type="button" @click="openFile">打开</button>
        <button type="button" @click="saveFile(false)">保存</button>
        <button type="button" @click="saveFile(true)">另存为</button>
        <button type="button" @click="isDark = !isDark">
          {{ isDark ? '亮色' : '暗色' }}
        </button>
      </div>
    </header>

    <main class="editor-area">
      <VrindEditor
        v-model="content"
        navigation
        asset-base-url="."
        :is-dark="isDark"
        :toolbar-fixed="true"
        :toolbar-offset="68"
      />
    </main>

    <footer class="statusbar">
      <span>{{ status }}</span>
      <span>{{ isDirty ? '未保存' : '已保存' }}</span>
    </footer>
  </div>
</template>
