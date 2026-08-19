<script setup lang="ts">
import {
  allToolbarKeys,
  defaultToolbarKeys,
  toolbarGroups,
  type EditorDemoSettings,
} from '../editor-options'

const props = defineProps<{ settings: EditorDemoSettings }>()
const emit = defineEmits<{
  change: [patch: Partial<EditorDemoSettings>]
}>()

function patch<K extends keyof EditorDemoSettings>(key: K, value: EditorDemoSettings[K]): void {
  emit('change', { [key]: value })
}

function valueOf(event: Event): string {
  return (event.target as HTMLInputElement | HTMLSelectElement).value
}

function checkedOf(event: Event): boolean {
  return (event.target as HTMLInputElement).checked
}

function numberOf(event: Event): number {
  return Number(valueOf(event))
}

function toggleToolbar(key: string, checked: boolean): void {
  const next = checked
    ? [...props.settings.toolbar, key]
    : props.settings.toolbar.filter((item) => item !== key)
  patch('toolbar', next)
}
</script>

<template>
  <aside class="settings-panel" aria-label="编辑器配置">
    <div class="settings-panel__header">
      <div>
        <h2>编辑器配置</h2>
        <p>{{ settings.toolbar.length }} / {{ allToolbarKeys.length }} 项工具已启用</p>
      </div>
      <button type="button" class="reset-button" @click="patch('toolbar', [...defaultToolbarKeys])">
        恢复默认
      </button>
    </div>

    <details open>
      <summary>基础设置</summary>
      <div class="setting-grid">
        <label>
          <span>编辑模式</span>
          <select :value="settings.editorMode" @change="patch('editorMode', valueOf($event) as EditorDemoSettings['editorMode'])">
            <option value="wysiwyg">所见即所得</option>
            <option value="ir">即时渲染</option>
            <option value="sv">分屏预览</option>
          </select>
        </label>
        <label>
          <span>编辑器高度</span>
          <select :value="settings.height" @change="patch('height', valueOf($event) as EditorDemoSettings['height'])">
            <option value="auto">自动</option>
            <option value="520">520 px</option>
            <option value="720">720 px</option>
          </select>
        </label>
        <label>
          <span>图标风格</span>
          <select :value="settings.icon" @change="patch('icon', valueOf($event) as EditorDemoSettings['icon'])">
            <option value="ant">Ant</option>
            <option value="material">Material</option>
          </select>
        </label>
        <label>
          <span>Tab 输入</span>
          <select :value="settings.tabSize" @change="patch('tabSize', valueOf($event) as EditorDemoSettings['tabSize'])">
            <option value="tab">制表符</option>
            <option value="2">2 空格</option>
            <option value="4">4 空格</option>
          </select>
        </label>
        <label class="setting-grid__wide">
          <span>占位提示</span>
          <input :value="settings.placeholder" @change="patch('placeholder', valueOf($event))" />
        </label>
        <label>
          <span>撤销间隔</span>
          <input type="number" min="100" step="100" :value="settings.undoDelay" @change="patch('undoDelay', numberOf($event))" />
        </label>
        <label>
          <span>工具栏偏移</span>
          <input type="number" min="0" :value="settings.toolbarOffset" @change="patch('toolbarOffset', numberOf($event))" />
        </label>
      </div>

      <div class="switch-list">
        <label><input type="checkbox" :checked="settings.typewriterMode" @change="patch('typewriterMode', checkedOf($event))" />打字机模式</label>
        <label><input type="checkbox" :checked="settings.disabled" @change="patch('disabled', checkedOf($event))" />只读状态</label>
        <label><input type="checkbox" :checked="settings.rtl" @change="patch('rtl', checkedOf($event))" />从右向左</label>
        <label><input type="checkbox" :checked="settings.linkOpen" @change="patch('linkOpen', checkedOf($event))" />允许打开链接</label>
        <label><input type="checkbox" :checked="settings.imagePreview" @change="patch('imagePreview', checkedOf($event))" />图片点击预览</label>
      </div>
    </details>

    <details open>
      <summary>工具栏</summary>
      <div class="toolbar-actions">
        <button type="button" @click="patch('toolbar', [...allToolbarKeys])">全部启用</button>
        <button type="button" @click="patch('toolbar', [])">全部关闭</button>
      </div>
      <div v-for="group in toolbarGroups" :key="group.label" class="tool-group">
        <h3>{{ group.label }}</h3>
        <div class="tool-grid">
          <label v-for="item in group.items" :key="item.key" :title="item.note">
            <input
              type="checkbox"
              :checked="settings.toolbar.includes(item.key)"
              @change="toggleToolbar(item.key, checkedOf($event))"
            />
            <span>{{ item.label }}</span>
          </label>
        </div>
      </div>
      <div class="switch-list switch-list--compact">
        <label><input type="checkbox" :checked="settings.toolbarFixed" @change="patch('toolbarFixed', checkedOf($event))" />滚动时固定工具栏</label>
        <label><input type="checkbox" :checked="settings.toolbarPinned" @change="patch('toolbarPinned', checkedOf($event))" />Vditor 固定工具栏</label>
        <label><input type="checkbox" :checked="settings.toolbarHidden" @change="patch('toolbarHidden', checkedOf($event))" />隐藏工具栏</label>
      </div>
    </details>

    <details>
      <summary>计数、大纲与尺寸</summary>
      <div class="switch-list">
        <label><input type="checkbox" :checked="settings.counterEnabled" @change="patch('counterEnabled', checkedOf($event))" />Vditor 计数器</label>
        <label><input type="checkbox" :checked="settings.outlineEnabled" @change="patch('outlineEnabled', checkedOf($event))" />初始显示大纲</label>
        <label><input type="checkbox" :checked="settings.resizeEnabled" @change="patch('resizeEnabled', checkedOf($event))" />允许拖动高度</label>
      </div>
      <div class="setting-grid">
        <label>
          <span>计数类型</span>
          <select :value="settings.counterType" :disabled="!settings.counterEnabled" @change="patch('counterType', valueOf($event) as EditorDemoSettings['counterType'])">
            <option value="markdown">Markdown</option>
            <option value="text">纯文本</option>
          </select>
        </label>
        <label>
          <span>最大字符</span>
          <input type="number" min="1" :disabled="!settings.counterEnabled" :value="settings.counterMax" @change="patch('counterMax', numberOf($event))" />
        </label>
        <label>
          <span>大纲位置</span>
          <select :value="settings.outlinePosition" :disabled="!settings.outlineEnabled" @change="patch('outlinePosition', valueOf($event) as EditorDemoSettings['outlinePosition'])">
            <option value="left">左侧</option>
            <option value="right">右侧</option>
          </select>
        </label>
        <label>
          <span>拖动条位置</span>
          <select :value="settings.resizePosition" :disabled="!settings.resizeEnabled" @change="patch('resizePosition', valueOf($event) as EditorDemoSettings['resizePosition'])">
            <option value="bottom">底部</option>
            <option value="top">顶部</option>
          </select>
        </label>
      </div>
    </details>

    <details>
      <summary>预览设置</summary>
      <div class="setting-grid">
        <label>
          <span>初始预览</span>
          <select :value="settings.previewMode" @change="patch('previewMode', valueOf($event) as EditorDemoSettings['previewMode'])">
            <option value="both">编辑与预览</option>
            <option value="editor">仅编辑器</option>
          </select>
        </label>
        <label>
          <span>预览延迟</span>
          <input type="number" min="0" step="100" :value="settings.previewDelay" @change="patch('previewDelay', numberOf($event))" />
        </label>
        <label class="setting-grid__wide">
          <span>预览最大宽度</span>
          <input type="number" min="320" step="40" :value="settings.previewMaxWidth" @change="patch('previewMaxWidth', numberOf($event))" />
        </label>
      </div>
    </details>
  </aside>
</template>

<style scoped>
.settings-panel {
  position: sticky;
  top: 72px;
  max-height: calc(100dvh - 88px);
  overflow: auto;
  border: 1px solid var(--line-color);
  border-radius: 10px;
  background: var(--bg-primary);
  color: var(--text-primary);
}

.settings-panel__header {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px;
  border-bottom: 1px solid var(--line-color);
  background: var(--modal-bg);
  backdrop-filter: blur(14px);
}

h2,
h3,
p {
  margin: 0;
}

h2 {
  font-size: 0.95rem;
}

h3 {
  margin: 14px 0 8px;
  color: var(--text-tertiary);
  font-size: 0.72rem;
  font-weight: 700;
}

p {
  margin-top: 3px;
  color: var(--text-tertiary);
  font-size: 0.72rem;
}

details {
  border-bottom: 1px solid var(--line-color);
}

summary {
  padding: 12px 16px;
  cursor: pointer;
  font-size: 0.8rem;
  font-weight: 700;
}

details > :not(summary) {
  margin-inline: 16px;
}

details > :last-child {
  margin-bottom: 16px;
}

.setting-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.setting-grid label {
  display: grid;
  gap: 5px;
  min-width: 0;
  color: var(--text-secondary);
  font-size: 0.7rem;
}

.setting-grid__wide {
  grid-column: 1 / -1;
}

input,
select,
button {
  box-sizing: border-box;
  min-height: 32px;
  border: 1px solid var(--line-color);
  border-radius: 6px;
  background: var(--bg-primary);
  color: var(--text-primary);
  font: inherit;
}

input,
select {
  width: 100%;
  padding: 5px 8px;
}

input:focus-visible,
select:focus-visible,
button:focus-visible,
summary:focus-visible {
  outline: 2px solid var(--accent-color);
  outline-offset: 2px;
}

button {
  padding: 5px 9px;
  cursor: pointer;
}

button:active {
  transform: translateY(1px);
}

.reset-button {
  white-space: nowrap;
  color: var(--accent-color);
}

.toolbar-actions {
  display: flex;
  gap: 8px;
}

.switch-list {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px 10px;
  margin-top: 12px;
}

.switch-list--compact {
  padding-top: 12px;
  border-top: 1px solid var(--line-color);
}

.switch-list label,
.tool-grid label {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 0.72rem;
}

.switch-list input,
.tool-grid input {
  width: 14px;
  min-height: auto;
  margin: 0;
  accent-color: var(--accent-color);
}

.tool-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 7px 10px;
}

input:disabled,
select:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

@media (max-width: 1100px) {
  .settings-panel {
    position: static;
    max-height: none;
  }
}
</style>
