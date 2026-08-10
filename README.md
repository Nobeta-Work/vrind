# Vrind

<p align="center">
    <img src="public/logo.png" width="30%"/>
</p>

<p align="center">
    <a href="https://www.npmjs.com/package/@nobeta/vrind">
        <img src="https://img.shields.io/npm/v/@nobeta/vrind.svg" alt="npm version"/>
    </a>
    <a href="./LICENSE">
        <img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="license"/>
    </a>
</p>

Vrind 是面向浏览器的代码特化、富文本与 Markdown 格式增强编辑器。它提供 Vue 3 组件、框架无关的 Core API，以及所见即所得、即时渲染和分屏预览等编辑模式。

> 该项目基于 [Vditor](https://github.com/Vanessa219/vditor) 开发，可见参数暂且参考 Vditor 配置。

## v0.2.1

- 支持多样选择列表及一致的编辑、预览样式。
- 支持 Callout、自定义标题、折叠和嵌套。
- 支持表格选择、复制、粘贴及行列增删。
- 支持 `==高亮文本==`、Mermaid、Markmap、KaTeX 和 PlantUML。
- 提供本地运行时资源与 Vite 资源插件，不依赖 CDN。
- 精简 Vditor 静态资源，仅分发当前功能所需文件。

## 安装

```bash
npm install @nobeta/vrind
```

## Vue 3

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

也可以全局安装组件：

```ts
import { createApp } from 'vue'
import Vrind from '@nobeta/vrind'
import '@nobeta/vrind/style.css'
import App from './App.vue'

createApp(App).use(Vrind).mount('#app')
```

组件包导出 `VrindEditor`、`VrindPreview`、相关类型以及默认安装插件。

### Vite 静态资源

Vrind 的 Markdown 解析器、代码高亮、数学公式、Mermaid 和 Markmap 等资源随 npm 包本地分发。在 `vite.config.ts` 中启用资源插件：

```ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { vrindAssets } from '@nobeta/vrind/vite'

export default defineConfig({
  plugins: [vue(), vrindAssets()],
})
```

插件在开发环境直接提供资源，并在生产构建时将精简资源复制到输出目录的 `dist/` 子目录。站点部署在子路径时，需要像上面的组件示例一样传入基于 `import.meta.env.BASE_URL` 的 `assetBaseUrl`。

## Core

```bash
npm install @nobeta/vrind-core
```

```ts
import { createVrindEditor } from '@nobeta/vrind-core'

const editor = createVrindEditor(document.querySelector('#editor')!, {
  value: '# Hello Vrind',
  mode: 'wysiwyg',
  assetBaseUrl: import.meta.env.BASE_URL.replace(/\/+$/, ''),
  onInput: (markdown) => console.log(markdown),
})

editor.destroy()
```

`@nobeta/vrind-core` 当前通过隔离的兼容适配器保持 Vditor 3.11.2 行为。Vditor 类型不会出现在 Vrind 的公共 API 中。

Core 的直接使用者需要自行托管兼容的运行时资源目录；Vite 项目建议安装 `@nobeta/vrind`，使用 `@nobeta/vrind/vite` 提供的资源插件。

## 工作区

```text
packages/core   @nobeta/vrind-core，框架无关编辑器 API
packages/vue    @nobeta/vrind，Vue 3 组件公开包
apps/demo       @nobeta/vrind-demo，Vite 演示站
```

## 本地开发

```bash
npm install
npm run dev
```

常用命令：

```bash
npm run build:core
npm run build:vue
npm run build:demo
npm test
```

## License

[MIT](./LICENSE)
