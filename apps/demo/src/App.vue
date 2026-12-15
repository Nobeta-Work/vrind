<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useTheme } from '@/composables/useTheme'
import { VrindEditor, VrindPreview, type VrindToolbarItem } from '@nobeta/vrind'
import EditorSettingsPanel from '@/components/EditorSettingsPanel.vue'
import {
  createDefaultEditorSettings,
  toolbarGroups,
  type EditorDemoSettings,
} from '@/editor-options'
import exampleContent from '../../../docs/EXAMPLE.md?raw'

type DemoMode = 'edit' | 'preview' | 'split'

const { isDark } = useTheme()
const currentMode = ref<DemoMode>('split')
const assetBaseUrl = import.meta.env.BASE_URL.replace(/\/+$/, '')
const initialContent = typeof exampleContent === 'string' ? exampleContent : ''
const editorContent = ref(initialContent)
const editorSettings = reactive(createDefaultEditorSettings())

const toolbar = computed<VrindToolbarItem[]>(() => {
  const groups = toolbarGroups
    .map((group) => group.items
      .filter((item) => editorSettings.toolbar.includes(item.key))
      .map((item) => item.key))
    .filter((items) => items.length > 0)
  return groups.flatMap((items, index) => index === 0 ? items : ['|', ...items])
})

const editorHeight = computed(() =>
  editorSettings.height === 'auto' ? 'auto' : Number(editorSettings.height)
)
const toolbarConfig = computed(() => ({
  pin: editorSettings.toolbarPinned,
  hide: editorSettings.toolbarHidden,
}))
const counter = computed(() => ({
  enable: editorSettings.counterEnabled,
  type: editorSettings.counterType,
  max: editorSettings.counterMax,
}))
const outline = computed(() => ({
  enable: editorSettings.outlineEnabled,
  position: editorSettings.outlinePosition,
}))
const resize = computed(() => ({
  enable: editorSettings.resizeEnabled,
  position: editorSettings.resizePosition,
}))
const preview = computed(() => ({
  mode: editorSettings.previewMode,
  delay: editorSettings.previewDelay,
  maxWidth: editorSettings.previewMaxWidth,
}))
const tab = computed(() => editorSettings.tabSize === 'tab'
  ? '\t'
  : ' '.repeat(Number(editorSettings.tabSize)))

const modeLabel = computed(() => {
  switch (currentMode.value) {
    case 'edit': return '编辑模式'
    case 'preview': return '预览模式'
    case 'split': return '对照模式'
  }
})

function toggleDark() {
  isDark.value = !isDark.value
}

function updateEditorSettings(patch: Partial<EditorDemoSettings>): void {
  Object.assign(editorSettings, patch)
}
</script>

<template>
  <div class="app-shell">
    <!-- 顶部导航 -->
    <header class="app-header">
      <div class="app-header__left">
        <h1 class="app-title">Vrind</h1>
        <span class="app-subtitle">Vrind 组件演示 v0.3.0</span>
      </div>
      <div class="app-header__center">
        <button
          v-for="mode in (['edit', 'preview', 'split'] as DemoMode[])"
          :key="mode"
          class="mode-btn"
          :class="{ active: currentMode === mode }"
          @click="currentMode = mode"
        >
          {{ mode === 'edit' ? '编辑' : mode === 'preview' ? '预览' : '对照' }}
        </button>
      </div>
      <div class="app-header__right">
        <button class="theme-btn" @click="toggleDark">
          {{ isDark ? '☀ 亮色' : '🌙 暗色' }}
        </button>
      </div>
    </header>

    <!-- 主内容区 -->
    <main class="app-main">
      <div class="demo-badge">{{ modeLabel }}</div>

      <!-- 编辑模式 -->
      <div v-if="currentMode === 'edit'" class="demo-panel demo-panel--edit">
        <div class="editor-workbench">
          <section class="editor-workbench__surface" aria-label="编辑器演示">
            <VrindEditor navigation
              v-model="editorContent"
              :is-dark="isDark"
              :asset-base-url="assetBaseUrl"
              :toolbar="[...toolbar, 'vrind-blocks']"
              :height="editorHeight"
              :mode="editorSettings.editorMode"
              :placeholder="editorSettings.placeholder"
              :disabled="editorSettings.disabled"
              :toolbar-fixed="editorSettings.toolbarFixed"
              :toolbar-offset="editorSettings.toolbarOffset"
              :toolbar-config="toolbarConfig"
              :counter="counter"
              :outline="outline"
              :resize="resize"
              :preview="preview"
              :typewriter-mode="editorSettings.typewriterMode"
              :tab="tab"
              :icon="editorSettings.icon"
              :rtl="editorSettings.rtl"
              :undo-delay="editorSettings.undoDelay"
              :link-open="editorSettings.linkOpen"
              :image-preview="editorSettings.imagePreview"
            />
          </section>
          <EditorSettingsPanel
            :settings="editorSettings"
            @change="updateEditorSettings"
          />
        </div>
      </div>

      <!-- 预览模式 -->
      <div v-else-if="currentMode === 'preview'" class="demo-panel demo-panel--preview">
        <VrindPreview
          :content="editorContent"
          :is-dark="isDark"
          :asset-base-url="assetBaseUrl"
        />
      </div>

      <!-- 对照模式 -->
      <div v-else class="demo-panel demo-panel--split">
        <div class="split-pane split-pane--editor">
          <div class="split-pane__label">编辑</div>
          <VrindEditor
            v-model="editorContent"
            :is-dark="isDark"
            :asset-base-url="assetBaseUrl"
            :toolbar-offset="64"
          />
        </div>
        <div class="split-pane split-pane--preview">
          <div class="split-pane__label">预览</div>
          <VrindPreview
            :content="editorContent"
            :is-dark="isDark"
            :asset-base-url="assetBaseUrl"
          />
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* 顶部导航 */
.app-header {
  position: sticky;
  top: 0;
  z-index: 500;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  height: 56px;
  border-bottom: 1px solid var(--line-color);
  background: var(--modal-bg);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

.app-header__left {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.app-title {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--accent-color);
}

.app-subtitle {
  font-size: 0.78rem;
  color: var(--text-tertiary);
  font-family: 'Lato', sans-serif;
}

.app-header__center {
  display: flex;
  gap: 4px;
}

.mode-btn {
  padding: 6px 16px;
  border: 1px solid var(--line-color);
  background: transparent;
  color: var(--text-secondary);
  font-size: 0.82rem;
  cursor: pointer;
  border-radius: 6px;
  transition: all 0.2s;
  font-family: 'Lato', sans-serif;
  font-weight: 600;
}

.mode-btn:hover {
  border-color: var(--accent-color);
  color: var(--accent-color);
}

.mode-btn.active {
  background: var(--accent-color);
  border-color: var(--accent-color);
  color: white;
}

.theme-btn {
  padding: 6px 14px;
  border: 1px solid var(--line-color);
  background: transparent;
  color: var(--text-secondary);
  font-size: 0.82rem;
  cursor: pointer;
  border-radius: 6px;
  font-family: 'Lato', sans-serif;
  font-weight: 600;
  transition: all 0.2s;
}

.theme-btn:hover {
  border-color: var(--accent-color);
  color: var(--accent-color);
}

/* 主内容区 */
.app-main {
  flex: 1;
  padding: 24px;
  max-width: 1440px;
  width: 100%;
  margin: 0 auto;
  box-sizing: border-box;
}

.demo-badge {
  display: inline-block;
  padding: 3px 12px;
  margin-bottom: 16px;
  border: 1px solid var(--accent-color);
  color: var(--accent-color);
  font-size: 0.72rem;
  font-family: 'Lato', sans-serif;
  font-weight: 700;
  border-radius: 4px;
  letter-spacing: 1px;
}

.demo-panel--edit {
  max-width: none;
}

.editor-workbench {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: 20px;
  align-items: start;
}

.editor-workbench__surface {
  min-width: 0;
}

.demo-panel--preview {
  max-width: 960px;
}

.demo-panel--split {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  align-items: start;
}

.split-pane {
  min-width: 0;
  overflow: hidden;
}

.split-pane__label {
  font-size: 0.75rem;
  font-family: 'Lato', sans-serif;
  font-weight: 700;
  color: var(--text-tertiary);
  letter-spacing: 2px;
  margin-bottom: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--line-color);
}

.split-pane--editor {
  overflow: visible;
}

.split-pane--preview {
  position: sticky;
  top: 80px;
  overflow: hidden;
}

@media (max-width: 960px) {
  .editor-workbench {
    grid-template-columns: 1fr;
  }

  .demo-panel--split {
    grid-template-columns: 1fr;
  }

  .app-header {
    flex-wrap: wrap;
    height: auto;
    padding: 12px 16px;
    gap: 8px;
    justify-content: center;
  }

  .app-header__center {
    order: 3;
    width: 100%;
    justify-content: center;
  }
}
</style>
