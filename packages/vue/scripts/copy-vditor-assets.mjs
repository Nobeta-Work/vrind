import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const vditorRoot = dirname(require.resolve('vditor/package.json'))
const prismRoot = dirname(require.resolve('prismjs/package.json'))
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

// Markmap's embedded Prism autoloader resolves grammars next to markmap.min.js.
const components = 'js/markmap/components'
const sources = new Map(files.map(file => [file, join(sourceRoot, file)]))
for (const filename of readdirSync(join(prismRoot, 'components'))) {
  if (filename.endsWith('.min.js')) {
    sources.set(join(components, filename), join(prismRoot, 'components', filename))
  }
}
sources.set(join(components, 'LICENSE.txt'), join(prismRoot, 'LICENSE'))

for (const [relativePath, source] of sources) {
  const target = join(targetRoot, relativePath)
  mkdirSync(dirname(target), { recursive: true })
  cpSync(source, target)
}

// Opt this script into Prism's manual mode before its embedded Prism starts.
// A document-wide highlightAll() would replace Vditor’s numbered code nodes.
const markmap = join(targetRoot, 'js/markmap/markmap.min.js')
writeFileSync(markmap, `document.currentScript?.setAttribute('data-manual', '');\n${readFileSync(markmap, 'utf8')}`)

// Markmap fences contain Markdown. Either grammar may finish loading first.
writeFileSync(
  join(targetRoot, components, 'prism-markmap.min.js'),
  'if(window.Prism?.languages){Prism.languages.markmap=Prism.languages.markdown||Prism.languages.plaintext;}\n',
)

for (const name of ['echarts', 'graphviz', 'flowchart.js', 'wavedrom', 'abcjs', 'smiles-drawer', 'i18n']) {
  cpSync(join(sourceRoot, 'js', name), join(targetRoot, 'js', name), {recursive:true})
}

const copied = readdirSync(targetRoot, { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile())
const bytes = copied.reduce((total, entry) => (
  total + statSync(join(entry.parentPath, entry.name)).size
), 0)

console.log(`Copied ${copied.length} Vrind runtime assets (${(bytes / 1024 / 1024).toFixed(2)} MiB)`)
