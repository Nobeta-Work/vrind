const TASK_STATUSES = new Set([
  ' ', 'x', '/', '-', '>', '<', '!', '?', 'i', 'S', '*', 'b', '""', 'n', 'l',
  'I', 'p', 'c', 'u', 'd', 'r', 't',
])

const CALLOUT_ALIASES: Record<string, string> = {
  summary: 'abstract',
  tldr: 'abstract',
  hint: 'tip',
  important: 'tip',
  check: 'success',
  done: 'success',
  help: 'question',
  faq: 'question',
  caution: 'warning',
  attention: 'warning',
  fail: 'failure',
  missing: 'failure',
  error: 'danger',
  cite: 'quote',
}

const CALLOUT_TITLES: Record<string, string> = {
  note: 'Note',
  abstract: 'Abstract',
  info: 'Info',
  todo: 'Todo',
  tip: 'Tip',
  success: 'Success',
  question: 'Question',
  warning: 'Warning',
  failure: 'Failure',
  danger: 'Danger',
  bug: 'Bug',
  example: 'Example',
  quote: 'Quote',
}

const findLeadingTextNode = (root: HTMLElement, ownerSelector?: string) => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let node = walker.nextNode()

  while (node) {
    const parent = node.parentElement
    if ((!ownerSelector || parent?.closest(ownerSelector) === root) && node.textContent?.trim()) {
      return node as Text
    }
    node = walker.nextNode()
  }

  return null
}

const normalizeTaskStatus = (status: string) => status === 'X' ? 'x' : status

const parseTaskMarker = (value: string) => {
  const match = value.match(/^\s*\[([^\]\r\n]{1,2})\](?:\s+|$)/)
  const status = normalizeTaskStatus(match?.[1] ?? '')
  if (!match || !TASK_STATUSES.has(status)) return null

  return {
    label: value.slice(match[0].length),
    sourceLength: match[0].length,
    status,
  }
}

const decorateTaskItem = (item: HTMLLIElement) => {
  if (item.dataset.vrindTaskStatus) return

  const checkbox = Array.from(item.children).find((child) => (
    child instanceof HTMLInputElement && child.type === 'checkbox'
  )) as HTMLInputElement | undefined

  if (checkbox) {
    const status = checkbox.checked ? 'x' : ' '
    item.dataset.vrindTaskStatus = status
    checkbox.dataset.vrindTaskMarker = status
    return
  }

  const leadingText = findLeadingTextNode(item, 'li')
  if (!leadingText) return

  const markerData = parseTaskMarker(leadingText.data)
  if (!markerData) return

  leadingText.data = leadingText.data.slice(markerData.sourceLength)
  const marker = document.createElement('span')
  marker.className = 'vrind-task-marker'
  marker.dataset.vrindTaskMarker = markerData.status
  marker.setAttribute('aria-hidden', 'true')
  leadingText.parentNode?.insertBefore(marker, leadingText)
  item.dataset.vrindTaskStatus = markerData.status
}

export const decorateTaskLists = (container: HTMLElement) => {
  container.querySelectorAll<HTMLLIElement>('li').forEach(decorateTaskItem)
}

interface CalloutMarker {
  type: string
  title: string
  fold?: '+' | '-'
  sourceLength: number
}

const parseCalloutMarker = (value: string): CalloutMarker | null => {
  const match = value.match(/^\s*\[!([a-z][a-z0-9_-]*)\]([+-])?(?:[ \t]+([^\r\n]*))?(?:\r?\n)?/i)
  if (!match) return null

  const requestedType = match[1]!.toLowerCase()
  const type = CALLOUT_ALIASES[requestedType] ?? requestedType
  if (!CALLOUT_TITLES[type]) return null

  return {
    type,
    title: match[3]?.trim() || CALLOUT_TITLES[type],
    fold: match[2] as '+' | '-' | undefined,
    sourceLength: match[0].length,
  }
}

const createCalloutTitle = (marker: CalloutMarker) => {
  const title = document.createElement(marker.fold ? 'button' : 'div')
  title.className = 'vrind-callout__title'

  if (title instanceof HTMLButtonElement) {
    title.type = 'button'
  }

  const icon = document.createElement('span')
  icon.className = 'vrind-callout__icon'
  icon.setAttribute('aria-hidden', 'true')

  const label = document.createElement('span')
  label.className = 'vrind-callout__label'
  label.textContent = marker.title

  title.append(icon, label)

  if (marker.fold) {
    const foldIcon = document.createElement('span')
    foldIcon.className = 'vrind-callout__fold'
    foldIcon.setAttribute('aria-hidden', 'true')
    title.append(foldIcon)
  }

  return title
}

const decorateCallout = (blockquote: HTMLQuoteElement) => {
  if (blockquote.dataset.vrindCallout) return

  const firstContent = blockquote.firstElementChild as HTMLElement | null
  if (!firstContent || firstContent.tagName === 'BLOCKQUOTE') return

  const textNode = findLeadingTextNode(firstContent)
  if (!textNode) return

  const marker = parseCalloutMarker(textNode.data)
  if (!marker) return

  textNode.data = textNode.data.slice(marker.sourceLength)
  if (!firstContent.textContent?.trim()) firstContent.remove()

  blockquote.dataset.vrindCallout = marker.type
  blockquote.classList.add('vrind-callout')

  const content = document.createElement('div')
  content.className = 'vrind-callout__content'
  while (blockquote.firstChild) content.appendChild(blockquote.firstChild)

  const title = createCalloutTitle(marker)
  blockquote.append(title, content)

  if (!marker.fold) return

  const setExpanded = (expanded: boolean) => {
    blockquote.classList.toggle('vrind-callout--collapsed', !expanded)
    title.setAttribute('aria-expanded', String(expanded))
  }

  setExpanded(marker.fold === '+')
  title.addEventListener('click', () => {
    setExpanded(title.getAttribute('aria-expanded') !== 'true')
  })
}

export const decorateCallouts = (container: HTMLElement) => {
  const callouts = Array.from(container.querySelectorAll<HTMLQuoteElement>('blockquote'))
  callouts.reverse().forEach(decorateCallout)
}

const decorateRuntimeTaskItem = (item: HTMLLIElement) => {
  if (item.querySelector(':scope > input[type="checkbox"]')) return

  const textNode = findLeadingTextNode(item, 'li')
  const marker = textNode ? parseTaskMarker(textNode.data) : null
  if (!marker) {
    item.classList.remove('vrind-runtime-task')
    delete item.dataset.vrindRuntimeTaskStatus
    delete item.dataset.vrindRuntimeTaskLabel
    return
  }

  item.classList.add('vrind-runtime-task')
  item.dataset.vrindRuntimeTaskStatus = marker.status
  item.dataset.vrindRuntimeTaskLabel = marker.label
}

const decorateRuntimeCallout = (blockquote: HTMLQuoteElement) => {
  const firstContent = blockquote.firstElementChild as HTMLElement | null
  const textNode = firstContent && firstContent.tagName !== 'BLOCKQUOTE'
    ? findLeadingTextNode(firstContent)
    : null
  const marker = textNode ? parseCalloutMarker(textNode.data) : null

  if (!firstContent || !textNode || !marker) {
    blockquote.classList.remove('vrind-runtime-callout', 'vrind-runtime-callout--collapsed')
    delete blockquote.dataset.vrindRuntimeCallout
    delete blockquote.dataset.vrindRuntimeCalloutFold
    return
  }

  const wasDecorated = blockquote.classList.contains('vrind-runtime-callout')
  blockquote.classList.add('vrind-runtime-callout')
  blockquote.dataset.vrindRuntimeCallout = marker.type

  firstContent.dataset.vrindRuntimeCalloutTitle = marker.title
  firstContent.dataset.vrindRuntimeCalloutBody = textNode.data.slice(marker.sourceLength).trim()

  if (marker.fold) {
    blockquote.dataset.vrindRuntimeCalloutFold = marker.fold
    blockquote.setAttribute('aria-expanded', String(marker.fold === '+' || (wasDecorated && !blockquote.classList.contains('vrind-runtime-callout--collapsed'))))
    if (!wasDecorated) {
      blockquote.classList.toggle('vrind-runtime-callout--collapsed', marker.fold === '-')
    }
  } else {
    delete blockquote.dataset.vrindRuntimeCalloutFold
    blockquote.removeAttribute('aria-expanded')
    blockquote.classList.remove('vrind-runtime-callout--collapsed')
  }
}

export const decorateRuntimeMarkdownFeatures = (editorElement: HTMLElement | null) => {
  if (!editorElement) return

  editorElement.querySelectorAll<HTMLElement>('.vditor-wysiwyg, .vditor-ir').forEach((surface) => {
    surface.querySelectorAll<HTMLLIElement>('li').forEach(decorateRuntimeTaskItem)
    const callouts = Array.from(surface.querySelectorAll<HTMLQuoteElement>('blockquote'))
    callouts.reverse().forEach(decorateRuntimeCallout)
  })
}

export interface VrindMarkdownRuntimeController {
  decorate(): void
  destroy(): void
}

export const createVrindMarkdownRuntime = (editorElement: HTMLElement): VrindMarkdownRuntimeController => {
  let frame = 0
  let editingElement: HTMLElement | null = null

  const decorate = () => decorateRuntimeMarkdownFeatures(editorElement)
  const schedule = () => {
    window.cancelAnimationFrame(frame)
    frame = window.requestAnimationFrame(decorate)
  }
  const syncSelection = () => {
    const selection = window.getSelection()
    const anchor = selection?.anchorNode
    const element = anchor instanceof HTMLElement ? anchor : anchor?.parentElement
    const next = element && editorElement.contains(element)
      ? element.closest<HTMLElement>('.vrind-runtime-task, .vrind-runtime-callout')
      : null

    if (editingElement === next) return
    editingElement?.classList.remove('vrind-runtime--editing')
    editingElement = next
    editingElement?.classList.add('vrind-runtime--editing')
  }
  const toggleFold = (event: MouseEvent) => {
    const callout = (event.target as HTMLElement | null)?.closest<HTMLQuoteElement>('.vrind-runtime-callout[data-vrind-runtime-callout-fold]')
    if (!callout) return

    const rect = callout.getBoundingClientRect()
    if (event.clientY > rect.top + 48 || event.clientX < rect.right - 48) return

    event.preventDefault()
    const collapsed = callout.classList.toggle('vrind-runtime-callout--collapsed')
    callout.setAttribute('aria-expanded', String(!collapsed))
  }

  const observer = new MutationObserver(schedule)
  observer.observe(editorElement, { childList: true, characterData: true, subtree: true })
  document.addEventListener('selectionchange', syncSelection)
  editorElement.addEventListener('click', toggleFold)
  decorate()

  return {
    decorate,
    destroy: () => {
      window.cancelAnimationFrame(frame)
      observer.disconnect()
      document.removeEventListener('selectionchange', syncSelection)
      editorElement.removeEventListener('click', toggleFold)
      editingElement?.classList.remove('vrind-runtime--editing')
    },
  }
}
