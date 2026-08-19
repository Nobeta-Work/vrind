import { decorateCallouts, decorateTaskLists } from './markdown-features'

const PREVIEW_ROOT_SELECTOR = '.vditor-reset, .vditor-preview .vditor-reset, .vditor-preview__content, .vditor-ir__preview, .vditor-wysiwyg__preview'

const SPECIAL_RENDER_LANGUAGES = new Set([
  'abc', 'mermaid', 'smiles', 'markmap', 'flowchart',
  'echarts', 'mindmap', 'plantuml', 'graphviz', 'math',
])

const normalizeCodeLanguage = (className: string) => {
  const match = className.match(/(?:^|\s)language-([^\s]+)/i)
  if (!match || !match[1]) {
    return 'plain text'
  }

  const language = match[1].trim()
  if (!language || language.toLowerCase() === 'plaintext' || language.toLowerCase() === 'plain-text') {
    return 'plain text'
  }

  return language
}

const decorateCodeBlocks = (container: HTMLElement) => {
  container.querySelectorAll<HTMLPreElement>('pre > code').forEach((code) => {
    const pre = code.parentElement as HTMLPreElement | null
    if (!pre) {
      return
    }

    // Skip the editable source blocks and only decorate rendered markdown output.
    if (pre.closest('.vditor-wysiwyg__pre, .vditor-ir__marker--pre')) {
      return
    }

    const lang = normalizeCodeLanguage(code.className)
    // Skip special render blocks (math, mermaid, etc.) — they use their own renderers
    if (SPECIAL_RENDER_LANGUAGES.has(lang)) {
      return
    }

    pre.dataset.mdLanguage = lang
  })
}

const normalizeCaptionTitle = (value?: string | null) => {
  const title = value?.trim()
  if (!title) {
    return ''
  }

  return title.replace(/^["']+|["']+$/g, '').trim()
}

const unwrapCaptionHost = (host: HTMLElement) => {
  const parent = host.parentNode
  const image = host.querySelector<HTMLImageElement>('img')

  if (parent && image) {
    parent.insertBefore(image, host)
  }

  host.remove()
}

const decorateImageCaptions = (container: HTMLElement) => {
  const captionedHosts = new Set<HTMLElement>()

  container.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
    // v0.2.2: captions read the `alt` text (`![alt](url)`), not the link title.
    const title = normalizeCaptionTitle(img.getAttribute('alt'))
    if (!title) {
      return
    }

    let host = img.parentElement as HTMLElement | null
    if (!host) {
      return
    }

    if (host.dataset.mdCaptionHost !== 'image') {
      const wrapper = document.createElement('span')
      wrapper.dataset.mdCaptionHost = 'image'
      host.insertBefore(wrapper, img)
      wrapper.appendChild(img)
      host = wrapper
    }

    host.dataset.mdCaption = title
    captionedHosts.add(host)
  })

  container.querySelectorAll<HTMLElement>('[data-md-caption]').forEach((block) => {
    if (!captionedHosts.has(block)) {
      delete block.dataset.mdCaption

      if (block.dataset.mdCaptionHost === 'image') {
        unwrapCaptionHost(block)
      }
    }
  })
}

export const decorateMarkdownContent = (root?: ParentNode | null) => {
  if (!root) {
    return
  }

  const containers = new Set<HTMLElement>()

  if (root instanceof HTMLElement && root.matches(PREVIEW_ROOT_SELECTOR)) {
    containers.add(root)
  }

  root.querySelectorAll<HTMLElement>(PREVIEW_ROOT_SELECTOR).forEach((container) => {
    containers.add(container)
  })

  containers.forEach((container) => {
    decorateCodeBlocks(container)
    decorateImageCaptions(container)
    decorateTaskLists(container)
    decorateCallouts(container)
  })
}

function extractLanguage(className: string): string {
  const match = className.match(/language-([^\s]+)/i)
  return match?.[1] ?? ''
}

export const decorateWysiwygCodeBlocks = (editorElement: HTMLElement | null) => {
  if (!editorElement) return

  editorElement
    .querySelectorAll<HTMLElement>('.vditor-wysiwyg__block[data-type="code-block"]')
    .forEach((block) => {
      const code = block.querySelector<HTMLElement>('pre > code')
      const lang = extractLanguage(code?.className ?? '')

      // Skip special render blocks (mermaid, math, etc.)
      if (!lang || SPECIAL_RENDER_LANGUAGES.has(lang)) {
        return
      }

      const previewPre = block.querySelector<HTMLElement>('pre.vditor-wysiwyg__preview')
      if (previewPre) {
        previewPre.dataset.mdLanguage = lang || 'plain text'
      }
    })
}

export const decorateIrCodeBlocks = (editorElement: HTMLElement | null) => {
  if (!editorElement) return

  editorElement
    .querySelectorAll<HTMLElement>('.vditor-ir__preview')
    .forEach((preview) => {
      // .vditor-ir__preview is a <pre> containing <code> directly
      const code = preview.querySelector<HTMLElement>('code')
      const lang = extractLanguage(code?.className ?? '')

      // Skip non-code blocks (math, mermaid, etc.) and blocks without language
      if (!lang || SPECIAL_RENDER_LANGUAGES.has(lang)) {
        return
      }

      preview.dataset.mdLanguage = lang || 'plain text'
    })
}

/**
 * Decorate image captions in WYSIWYG editor content area (main body + code block previews).
 */
export const decorateWysiwygCaptions = (editorElement: HTMLElement | null) => {
  if (!editorElement) return

  const containers = new Set<HTMLElement>()

  // Main WYSIWYG content area — images outside code blocks
  const wysiwygBody = editorElement.querySelector<HTMLElement>('.vditor-wysiwyg')
  if (wysiwygBody) {
    containers.add(wysiwygBody)
  }

  // Code block previews inside WYSIWYG
  editorElement
    .querySelectorAll<HTMLElement>('.vditor-wysiwyg__preview')
    .forEach((el) => containers.add(el))

  containers.forEach((container) => {
    decorateImageCaptions(container)
  })
}

/**
 * Decorate image captions in IR editor (main body + code block previews).
 */
export const decorateIrCaptions = (editorElement: HTMLElement | null) => {
  if (!editorElement) return

  // Main IR content area — images outside code blocks
  const irBody = editorElement.querySelector<HTMLElement>('.vditor-ir')
  if (irBody) {
    decorateImageCaptions(irBody)
  }

  // Code block previews inside IR
  editorElement
    .querySelectorAll<HTMLElement>('.vditor-ir__preview')
    .forEach((container) => {
      decorateImageCaptions(container)
    })
}
