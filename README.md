# Vrind

Vrind 是面向 Web 与桌面端的 Markdown 编辑器项目。v0.2.0 正在从单体 Vue 应用迁移为独立核心、Vue 组件、演示站和 Electron 软件组成的 npm workspace。

## 工作区

```text
packages/core   @vrind/core，框架无关编辑器 API
packages/vue    @vrind/vue，Vue 3 组件
apps/demo       Vite 演示站
apps/app        Electron 桌面软件
```

`@vrind/core` 当前通过隔离的兼容适配器保持 Vditor 3.11.2 行为，后续会将 fork 模块逐步导入并替换该适配器。Vditor 类型不会出现在 Vrind 的公共 API 中。

## 开发

```bash
npm install
npm run dev
```

常用命令：

```bash
npm run build          # 构建并检查全部 workspace
npm test               # 运行全部测试
npm run build:core     # 仅构建 core
npm run build:vue      # 仅构建 Vue 组件包
npm run build:demo     # 仅构建 demo
npm run package:win    # 生成 Windows 安装器
```

## Vue 3

```ts
import { createApp } from 'vue'
import { VrindEditor, VrindPreview } from '@vrind/vue'
import '@vrind/vue/style.css'

const app = createApp(App)
app.component('VrindEditor', VrindEditor)
app.component('VrindPreview', VrindPreview)
```

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { VrindEditor } from '@vrind/vue'

const markdown = ref('# Hello Vrind')
</script>

<template>
  <VrindEditor v-model="markdown" />
</template>
```

也可以安装全部组件：

```ts
import Vrind from '@vrind/vue'
import '@vrind/vue/style.css'

app.use(Vrind)
```

## Core

```ts
import { createVrindEditor } from '@vrind/core'

const editor = createVrindEditor(document.querySelector('#editor')!, {
  value: '# Hello Vrind',
  mode: 'wysiwyg',
  onInput: (markdown) => console.log(markdown),
})

editor.destroy()
```

## Electron

桌面端采用 Electron Forge。渲染层通过隔离的 preload API 执行 Markdown 文件的打开与保存，不直接获得 Node.js 或任意文件系统权限。

Windows 安装器输出到：

```text
apps/app/out/make/squirrel.windows/x64/Vrind-Setup.exe
```

当前安装器未进行代码签名，仅用于开发与测试分发。
