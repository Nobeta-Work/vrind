# Vrind

Vrind 是面向 Vue 3 的 Markdown 编辑器组件。

v0.2.0 正在从单体 Vue 应用迁移为独立核心、Vue 组件和 Vite 演示站组成的 npm workspace。

## 安装

```bash
npm install @nobeta/vrind
```

## Vue 3

按需引入组件：

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { VrindEditor } from '@nobeta/vrind'
import '@nobeta/vrind/style.css'

const markdown = ref('# Hello Vrind')
</script>

<template>
  <VrindEditor v-model="markdown" />
</template>
```

也可以全局安装全部组件：

```ts
import { createApp } from 'vue'
import Vrind from '@nobeta/vrind'
import '@nobeta/vrind/style.css'
import App from './App.vue'

createApp(App).use(Vrind).mount('#app')
```

组件包导出 `VrindEditor`、`VrindPreview`、相关类型以及默认安装插件。

## 工作区

```text
packages/core   @nobeta/vrind-core，框架无关编辑器 API
packages/vue    @nobeta/vrind，Vue 3 组件公开包
apps/demo       @nobeta/vrind-demo，Vite 演示站
```

`@nobeta/vrind-core` 当前通过隔离的兼容适配器保持 Vditor 3.11.2 行为，后续会将 fork 模块逐步导入并替换该适配器。Vditor 类型不会出现在 Vrind 的公共 API 中。

## 本地开发

```bash
npm install
npm run dev
```

常用命令：

```bash
npm run build:core     # 构建 core
npm run build:vue      # 构建 Vue 组件包
npm run build:demo     # 构建 demo
npm test               # 运行测试
```

## Core

```ts
import { createVrindEditor } from '@nobeta/vrind-core'

const editor = createVrindEditor(document.querySelector('#editor')!, {
  value: '# Hello Vrind',
  mode: 'wysiwyg',
  onInput: (markdown) => console.log(markdown),
})

editor.destroy()
```
