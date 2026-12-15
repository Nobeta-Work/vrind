import { cpSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const vditorRoot = dirname(require.resolve('vditor/package.json'))
const sourceRoot = join(vditorRoot, 'dist')
const targetRoot = join(packageRoot, 'dist', 'assets', 'dist')

const files = [
  'css/content-theme/dark.css',
  'css/content-theme/light.css',
  'js/highlight.js/highlight.min.js',
  'js/highlight.js/styles/github.min.css',
  'js/highlight.js/styles/github-dark.min.css',
  'js/highlight.js/third-languages.js',
  'js/icons/ant.js',
  'js/icons/material.js',
  'js/katex/katex.min.css',
  'js/katex/katex.min.js',
  'js/katex/mhchem.min.js',
  'js/lute/lute.min.js',
  'js/markmap/katex.min.css',
  'js/markmap/markmap.min.js',
  'js/markmap/prism.css',
  'js/mermaid/mermaid.min.js',
  'js/plantuml/plantuml-encoder.min.js',
]

const katexFontRoot = join(sourceRoot, 'js', 'katex', 'fonts')
for (const filename of readdirSync(katexFontRoot)) {
  if (filename.endsWith('.woff2')) {
    files.push(`js/katex/fonts/${filename}`)
  }
}

rmSync(targetRoot, { force: true, recursive: true })

for (const relativePath of files) {
  const source = join(sourceRoot, relativePath)
  const target = join(targetRoot, relativePath)
  mkdirSync(dirname(target), { recursive: true })
  cpSync(source, target)
}

for (const name of ['echarts', 'graphviz', 'flowchart.js', 'wavedrom', 'abcjs', 'smiles-drawer', 'i18n']) {
  cpSync(join(sourceRoot, 'js', name), join(targetRoot, 'js', name), {recursive:true})
}

const bytes = files.reduce((total, relativePath) => (
  total + statSync(join(targetRoot, relativePath)).size
), 0)

console.log(`Copied ${files.length} Vrind runtime assets (${(bytes / 1024 / 1024).toFixed(2)} MiB)`)
