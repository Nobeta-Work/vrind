<div align="center">

<img src="public/logo.png" width="30%"/>

# Vrind

<p align="center">

  <a href="https://www.npmjs.com/package/@nobeta/vrind">
    <img src="https://img.shields.io/npm/v/@nobeta/vrind.svg" alt="npm version"/>
  </a>

  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="license"/>
  </a>

</p>

[**简体中文**](./README.md) · [**English**](docs/README_EN.md)

</div>

Vrind is a Markdown editor specialized, enhanced, and enriched for **code-oriented scenarios**. It provides Vue 3 components, a framework-agnostic Core API, and multiple editing modes including WYSIWYG, instant rendering, and split-screen preview.

| Category | Features |
| ------- | -------------------- |
| Specialized | Real-time code block rendering |
| Enhanced | Smart bracket auto-completion and skip-out, Tab indentation |
| Enriched | Callout rendering |

> This project is built on top of [**Vditor**](https://github.com/Vanessa219/vditor). For now, available configuration options can be referenced from Vditor's configuration.

## Installation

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

You can also install the components globally:

```ts
import { createApp } from 'vue'
import Vrind from '@nobeta/vrind'
import '@nobeta/vrind/style.css'
import App from './App.vue'

createApp(App).use(Vrind).mount('#app')
```

The package exports `VrindEditor`, `VrindPreview`, related types, and the default installation plugin.

### Vite Static Assets

Resources required by Vrind's Markdown parser, syntax highlighting, mathematical formulas, Mermaid, Markmap, and other features are distributed locally with the npm package. Enable the asset plugin in `vite.config.ts`:

```ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { vrindAssets } from '@nobeta/vrind/vite'

export default defineConfig({
  plugins: [vue(), vrindAssets()],
})
```

The plugin serves these assets directly in development and copies a minimized asset set into the `dist/` subdirectory of the build output for production.

If your site is deployed under a subpath, pass an `assetBaseUrl` based on `import.meta.env.BASE_URL`, as shown in the component example above.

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

`@nobeta/vrind-core` currently preserves Vditor 3.11.2 behavior through an isolated compatibility adapter. Vditor types are not exposed through Vrind's public API.

Direct users of Core need to host a compatible runtime asset directory themselves. For Vite projects, it is recommended to install `@nobeta/vrind` and use the asset plugin provided by `@nobeta/vrind/vite`.

## Workspace

```text
packages/core   @nobeta/vrind-core, framework-agnostic editor API
packages/vue    @nobeta/vrind, public Vue 3 component package
apps/demo       @nobeta/vrind-demo, Vite demo site
```

## Local Development

```bash
npm install

npm run dev
```

Common commands:

```bash
npm run build:core

npm run build:vue

npm run build:demo

npm test
```

## License

[MIT](./LICENSE)