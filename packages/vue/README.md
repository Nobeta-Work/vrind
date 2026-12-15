# @nobeta/vrind

Vrind 的 Vue 3 Markdown 编辑器组件包。

## 安装

```bash
npm install @nobeta/vrind
```

## 使用

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { VrindEditor } from '@nobeta/vrind'
import '@nobeta/vrind/style.css'

const markdown = ref('# Hello Vrind')
const assetBaseUrl = import.meta.env.BASE_URL.replace(/\/+$/, '')
</script>

<template>
  <VrindEditor
    v-model="markdown"
    :asset-base-url="assetBaseUrl"
  />
</template>
```

## Vite 静态资源

在 `vite.config.ts` 中启用随包提供的资源插件：

```ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { vrindAssets } from '@nobeta/vrind/vite'

export default defineConfig({
  plugins: [vue(), vrindAssets()],
})
```

插件会在开发环境提供资源，并在生产构建时复制所需的 Lute、代码高亮、KaTeX、Mermaid、Markmap、PlantUML、图标和内容主题。资源本地分发，不依赖 CDN。

## 导出

- `VrindEditor`
- `VrindPreview`
- Vue 安装插件
- 组件 Props、事件和编辑器实例类型

## License

MIT

## 编辑与同步

- 在空段落输入 `/` 选择内容块，或使用 `Ctrl + /`、`⌘ + /`。Esc 返回编辑位置。
- 设置 `navigation` 可显示随文大纲和当前章节的代码示例。
- 所见即所得和即时渲染模式下，现代浏览器通过 CSS Custom Highlight API 给可编辑源码着色。建议在围栏中指定语言。高亮不往正文插入标签。
- 使用组件实例的 `flush()` 可立即将尚未触发输入回调的 Markdown 同步到 `v-model`。在主动保存或切换文档前调用。持久化由宿主应用负责。
