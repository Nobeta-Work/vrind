import { describe, expect, it } from 'vitest'

import { decorateMarkdownContent } from './markdown'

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

  it('does not decorate special renderer blocks', () => {
    const root = createPreview('<pre><code class="language-mermaid">graph TD</code></pre>')

    decorateMarkdownContent(root)

    expect(root.querySelector('pre')?.dataset.mdLanguage).toBeUndefined()
  })

  it('adds and later removes an image caption without duplicating wrappers', () => {
    const root = createPreview('<p><img src="example.png" title="Caption"></p>')

    decorateMarkdownContent(root)
    decorateMarkdownContent(root)

    const image = root.querySelector('img')
    const host = root.querySelector<HTMLElement>('[data-md-caption-host="image"]')
    expect(host?.dataset.mdCaption).toBe('Caption')
    expect(root.querySelectorAll('[data-md-caption-host="image"]')).toHaveLength(1)

    image?.removeAttribute('title')
    decorateMarkdownContent(root)

    expect(root.querySelector('[data-md-caption-host="image"]')).toBeNull()
    expect(root.querySelector('p > img')).toBe(image)
  })
})
