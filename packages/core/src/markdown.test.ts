import { describe, expect, it } from 'vitest'

import {
  decorateIrCodeBlocks,
  decorateMarkdownContent,
  decorateWysiwygCodeBlocks,
} from './markdown'

const createPreview = (html: string): HTMLDivElement => {
  const root = document.createElement('div')
  root.className = 'vditor-reset'
  root.innerHTML = html
  return root
}

describe('decorateMarkdownContent', () => {
  it('adds a normalized language label to regular code blocks', () => {
    const root = createPreview('<pre><code class="language-ts">const value = 1</code></pre>')

    decorateMarkdownContent(root)

    expect(root.querySelector('pre')?.dataset.mdLanguage).toBe('ts')
  })

  it('counts an unterminated final line exactly once, including blank lines', () => {
    const root = createPreview('<pre><code class="language-yaml">a: 1\n\nb: 2<span class="vditor-linenumber__rows"><span></span><span></span></span></code></pre>')
    decorateMarkdownContent(root)
    decorateMarkdownContent(root)
    expect(root.querySelectorAll('.vditor-linenumber__rows > span')).toHaveLength(3)
    expect(root.querySelector('code')?.textContent).toBe('a: 1\n\nb: 2')
  })

  it('handles delayed highlighting without numbering the trailing newline', async () => {
    const root = createPreview('<pre><code>one</code></pre><pre><code>two\n</code></pre>')
    decorateMarkdownContent(root)
    const [first, second] = root.querySelectorAll('code')
    first!.insertAdjacentHTML('beforeend', '<span class="vditor-linenumber__rows"></span>')
    second!.insertAdjacentHTML('beforeend', '<span class="vditor-linenumber__rows"><span></span></span>')
    await new Promise(resolve => setTimeout(resolve, 10))
    for (const code of [first!, second!]) {
      expect(code.querySelectorAll('.vditor-linenumber__rows > span')).toHaveLength(1)
    }
  })

  it('does not decorate special renderer blocks', () => {
    const root = createPreview('<pre><code class="language-mermaid">graph TD</code></pre>')

    decorateMarkdownContent(root)

    expect(root.querySelector('pre')?.dataset.mdLanguage).toBeUndefined()
  })

  it('renders the image alt text as caption and drops it when alt is cleared', () => {
    const root = createPreview('<p><img src="example.png" alt="Caption"></p>')

    decorateMarkdownContent(root)
    decorateMarkdownContent(root)

    const image = root.querySelector('img')
    const host = root.querySelector<HTMLElement>('[data-md-caption-host="image"]')
    expect(host?.dataset.mdCaption).toBe('Caption')
    expect(root.querySelectorAll('[data-md-caption-host="image"]')).toHaveLength(1)

    image?.removeAttribute('alt')
    decorateMarkdownContent(root)

    expect(root.querySelector('[data-md-caption-host="image"]')).toBeNull()
    expect(root.querySelector('p > img')).toBe(image)
  })

  it('ignores the link title and empty alt when building captions', () => {
    const root = createPreview(
      '<p><img src="a.png" title="A Title"></p><p><img src="b.png" alt=""></p>'
    )

    decorateMarkdownContent(root)

    expect(root.querySelector('[data-md-caption]')).toBeNull()
  })
})

describe('editable code blocks', () => {
  it('uses the WYSIWYG source as the single visible code surface', () => {
    const editor = document.createElement('div')
    editor.innerHTML = `
      <div class="vditor-wysiwyg__block" data-type="code-block">
        <pre class="vditor-wysiwyg__pre" style="display: none"><code class="language-ts">const value = 1</code></pre>
        <pre class="vditor-wysiwyg__preview"><code class="language-ts">const value = 1</code></pre>
      </div>`

    decorateWysiwygCodeBlocks(editor)

    const source = editor.querySelector<HTMLElement>('.vditor-wysiwyg__pre')
    const preview = editor.querySelector<HTMLElement>('.vditor-wysiwyg__preview')
    expect(source?.dataset.mdLanguage).toBe('ts')
    expect(source?.dataset.vrindCodeEditor).toBe('true')
    expect(preview?.dataset.vrindCodePreview).toBe('true')
    expect(preview?.dataset.mdLanguage).toBe('ts')
    expect(source?.parentElement?.dataset.vrindCodeBlock).toBe('true')
  })

  it('uses the IR marker source while retaining the opening fence', () => {
    const editor = document.createElement('div')
    editor.innerHTML = `
      <span data-type="code-block-open-marker">\`\`\`</span><span data-type="code-block-info">py</span>
      <pre class="vditor-ir__marker--pre"><code class="language-py">print()</code></pre>
      <pre class="vditor-ir__preview"><code class="language-py">print()</code></pre>`

    decorateIrCodeBlocks(editor)

    const source = editor.querySelector<HTMLElement>('.vditor-ir__marker--pre')
    const preview = editor.querySelector<HTMLElement>('.vditor-ir__preview')
    expect(editor.querySelector('[data-type="code-block-open-marker"]')?.textContent).toBe('```')
    expect(source?.dataset.mdLanguage).toBe('py')
    expect(source?.dataset.vrindCodeEditor).toBe('true')
    expect(preview?.dataset.vrindCodePreview).toBe('true')
    expect(source?.parentElement?.dataset.vrindCodeBlock).toBe('true')
  })

  it('keeps special renderer previews separate and clears stale decoration', () => {
    const editor = document.createElement('div')
    editor.innerHTML = `
      <div class="vditor-wysiwyg__block" data-type="code-block" data-vrind-code-block="true">
        <pre class="vditor-wysiwyg__pre" data-md-language="js" data-vrind-code-editor="true"><code class="language-mermaid">graph TD</code></pre>
        <pre class="vditor-wysiwyg__preview" data-vrind-code-preview="true"><code class="language-mermaid">graph TD</code></pre>
      </div>`

    decorateWysiwygCodeBlocks(editor)

    const source = editor.querySelector<HTMLElement>('.vditor-wysiwyg__pre')
    const preview = editor.querySelector<HTMLElement>('.vditor-wysiwyg__preview')
    expect(source?.dataset.vrindCodeEditor).toBeUndefined()
    expect(source?.dataset.mdLanguage).toBeUndefined()
    expect(preview?.dataset.vrindCodePreview).toBeUndefined()
    expect(source?.parentElement?.dataset.vrindCodeBlock).toBeUndefined()
  })

  it('labels language-less code as plain text', () => {
    const editor = document.createElement('div')
    editor.innerHTML = `
      <pre class="vditor-ir__marker--pre"><code>value</code></pre>
      <pre class="vditor-ir__preview"><code>value</code></pre>`

    decorateIrCodeBlocks(editor)

    expect(editor.querySelector<HTMLElement>('.vditor-ir__marker--pre')?.dataset.mdLanguage)
      .toBe('plain text')
  })
})
