import { decorateCallouts, decorateTaskLists } from './markdown-features.js'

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

const awaitingGutter = new WeakSet<HTMLElement>()

// Vditor 4 drops the last split item as a trailing newline. YAML front matter
// and some raw code blocks have a real final line instead. Leave the text intact.
function completeLineNumbers(code: HTMLElement) {
  const text = code.textContent
  if (!text || /[\r\n]$/.test(text) || awaitingGutter.has(code)) return

  const sync = () => {
    const rows = code.querySelector(':scope > .vditor-linenumber__rows')
    if (!rows) return false
    const lines = text.split(/\r\n|\r|\n/).length
    if (rows.childElementCount === lines - 1) {
      rows.appendChild(code.ownerDocument.createElement('span'))
    }
    return true
  }
  if (sync()) return

  // Highlight.js may finish after the preview's ready callback.
  awaitingGutter.add(code)
  const observer = new MutationObserver(() => {
    if (!sync()) return
    observer.disconnect()
    awaitingGutter.delete(code)
  })
  observer.observe(code, { childList: true })
}

const decorateCodeBlocks = (container: HTMLElement) => {
  container.querySelectorAll<HTMLElement>('pre > code').forEach((code) => {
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
    completeLineNumbers(code)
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

const clearUnifiedCodeBlock = (
  source: HTMLElement | null,
  preview: HTMLElement | null,
) => {
  const block = source?.parentElement
  if (block && preview?.parentElement === block) {
    delete block.dataset.vrindCodeBlock
  }
  if (source) {
    delete source.dataset.mdLanguage
    delete source.dataset.vrindCodeEditor
  }
  if (preview) {
    delete preview.dataset.mdLanguage
    delete preview.dataset.vrindCodePreview
  }
}

const decorateUnifiedCodeBlock = (
  source: HTMLElement | null,
  preview: HTMLElement | null,
) => {
  if (!source || !preview) return

  const sourceCode = source.querySelector<HTMLElement>('code')
  const previewCode = preview.querySelector<HTMLElement>('code')
  const language = normalizeCodeLanguage(
    sourceCode?.className || previewCode?.className || '',
  )

  // Diagram-like languages still need a separate rendered result. Ordinary
  // fenced code uses its source node as the single visible editing surface.
  if (SPECIAL_RENDER_LANGUAGES.has(language.toLowerCase())) {
    clearUnifiedCodeBlock(source, preview)
    return
  }

  const block = source.parentElement
  if (block && preview.parentElement === block) {
    block.dataset.vrindCodeBlock = 'true'
  }
  source.dataset.mdLanguage = language
  source.dataset.vrindCodeEditor = 'true'
  preview.dataset.mdLanguage = language
  preview.dataset.vrindCodePreview = 'true'
}

export const decorateWysiwygCodeBlocks = (editorElement: HTMLElement | null) => {
  if (!editorElement) return

  editorElement
    .querySelectorAll<HTMLElement>('.vditor-wysiwyg__block[data-type="code-block"]')
    .forEach((block) => {
      const previewPre = block.querySelector<HTMLElement>('pre.vditor-wysiwyg__preview')
      const sourcePre = Array.from(block.children).find((child) => (
        child instanceof HTMLElement
        && child.tagName === 'PRE'
        && !child.classList.contains('vditor-wysiwyg__preview')
      )) as HTMLElement | undefined

      decorateUnifiedCodeBlock(sourcePre ?? null, previewPre)
    })
}

export const decorateIrCodeBlocks = (editorElement: HTMLElement | null) => {
  if (!editorElement) return

  editorElement
    .querySelectorAll<HTMLElement>('.vditor-ir__preview')
    .forEach((preview) => {
      const source = preview.previousElementSibling
      const sourcePre = source instanceof HTMLElement
        && source.classList.contains('vditor-ir__marker--pre')
        ? source
        : null

      decorateUnifiedCodeBlock(sourcePre, preview)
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
