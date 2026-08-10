# @nobeta/vrind-core

Vrind 的框架无关编辑器核心 API。

## 安装

```bash
npm install @nobeta/vrind-core
```

## 使用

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

Core 的直接使用者需要通过 `assetBaseUrl` 自行托管兼容的运行时资源目录。在 Vue 3/Vite 项目中，建议安装 `@nobeta/vrind`，并使用 `@nobeta/vrind/vite` 提供的静态资源插件。

## License

MIT
