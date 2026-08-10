import { describe, expect, it } from 'vitest'

import {
  decorateCallouts,
  decorateRuntimeMarkdownFeatures,
  decorateTaskLists,
} from './markdown-features'

const createRoot = (html: string) => {
  const root = document.createElement('div')
  root.innerHTML = html
  return root
}

describe('decorateTaskLists', () => {
  it('covers every task status documented in docs/EXAMPLE.md', () => {
    const statuses = [' ', 'X', '/', '-', '>', '<', '!', '?', 'i', 'S', '*', 'b', '""', 'n', 'l', 'I', 'p', 'c', 'u', 'd', 'r', 't']
    const root = createRoot('<ul></ul>')
    const list = root.querySelector('ul')!
    statuses.forEach((status) => {
      const item = document.createElement('li')
      item.textContent = `[${status}] item`
      list.appendChild(item)
    })

    decorateTaskLists(root)

    expect(Array.from(root.querySelectorAll<HTMLLIElement>('li'), (item) => item.dataset.vrindTaskStatus))
      .toEqual(statuses.map((status) => status === 'X' ? 'x' : status))
    expect(root.querySelectorAll('.vrind-task-marker')).toHaveLength(statuses.length)
    expect(root.textContent).not.toContain('[?]')
  })

  it('uses native task checkboxes and does not steal a nested task marker', () => {
    const root = createRoot('<ul><li><input type="checkbox" checked> done<ul><li>[?] nested</li></ul></li></ul>')

    decorateTaskLists(root)
    decorateTaskLists(root)

    const items = root.querySelectorAll<HTMLLIElement>('li')
    expect(items[0]?.dataset.vrindTaskStatus).toBe('x')
    expect(items[1]?.dataset.vrindTaskStatus).toBe('?')
    expect(root.querySelectorAll('.vrind-task-marker')).toHaveLength(1)
  })
})

describe('decorateCallouts', () => {
  it('renders the documented types and resolves aliases', () => {
    const types = ['note', 'summary', 'tldr', 'info', 'todo', 'hint', 'important', 'check', 'done', 'help', 'faq', 'caution', 'attention', 'fail', 'missing', 'error', 'bug', 'example', 'cite']
    const root = createRoot(types.map((type) => `<blockquote><p>[!${type}]</p><p>body</p></blockquote>`).join(''))

    decorateCallouts(root)

    expect(Array.from(root.querySelectorAll<HTMLQuoteElement>('.vrind-callout'), (item) => item.dataset.vrindCallout))
      .toEqual(['note', 'abstract', 'abstract', 'info', 'todo', 'tip', 'tip', 'success', 'success', 'question', 'question', 'warning', 'warning', 'failure', 'failure', 'danger', 'bug', 'example', 'quote'])
  })

  it('keeps body text, supports custom titles, folding and repeated decoration', () => {
    const root = createRoot('<blockquote><p>[!question]- 默认折叠\n这是内容部分</p></blockquote>')

    decorateCallouts(root)
    decorateCallouts(root)

    const callout = root.querySelector<HTMLQuoteElement>('.vrind-callout')!
    const title = callout.querySelector<HTMLButtonElement>('.vrind-callout__title')!
    expect(callout.querySelector('.vrind-callout__label')?.textContent).toBe('默认折叠')
    expect(callout.querySelector('.vrind-callout__content')?.textContent).toBe('这是内容部分')
    expect(callout.classList.contains('vrind-callout--collapsed')).toBe(true)
    expect(root.querySelectorAll('.vrind-callout__title')).toHaveLength(1)

    title.click()
    expect(title.getAttribute('aria-expanded')).toBe('true')
    expect(callout.classList.contains('vrind-callout--collapsed')).toBe(false)
  })

  it('decorates nested callouts independently', () => {
    const root = createRoot('<blockquote><p>[!warning] 外层警告</p><p>外层内容</p><blockquote><p>[!info] 内层信息</p><p>内层内容</p></blockquote></blockquote>')

    decorateCallouts(root)

    expect(root.querySelectorAll('.vrind-callout')).toHaveLength(2)
    expect(root.querySelector<HTMLQuoteElement>('.vrind-callout')?.dataset.vrindCallout).toBe('warning')
    expect(root.querySelector<HTMLQuoteElement>('.vrind-callout .vrind-callout')?.dataset.vrindCallout).toBe('info')
  })
})

describe('decorateRuntimeMarkdownFeatures', () => {
  it('annotates WYSIWYG tasks and callouts without changing their source DOM', () => {
    const root = createRoot(`
      <div class="vditor-wysiwyg">
        <ul><li>[?] 疑问</li><li>[""] 引用</li></ul>
        <blockquote><p data-block="0">[!question]- 默认折叠\n正文</p></blockquote>
      </div>
    `)
    const surface = root.querySelector('.vditor-wysiwyg')!
    const sourceHtml = surface.innerHTML

    decorateRuntimeMarkdownFeatures(root)

    const tasks = root.querySelectorAll<HTMLLIElement>('.vrind-runtime-task')
    const callout = root.querySelector<HTMLQuoteElement>('.vrind-runtime-callout')!
    expect(Array.from(tasks, (item) => item.dataset.vrindRuntimeTaskStatus)).toEqual(['?', '""'])
    expect(tasks[0]?.dataset.vrindRuntimeTaskLabel).toBe('疑问')
    expect(callout.dataset.vrindRuntimeCallout).toBe('question')
    expect(callout.firstElementChild?.getAttribute('data-vrind-runtime-callout-title')).toBe('默认折叠')
    expect(callout.firstElementChild?.getAttribute('data-vrind-runtime-callout-body')).toBe('正文')
    expect(callout.classList.contains('vrind-runtime-callout--collapsed')).toBe(true)
    expect(surface.textContent).toContain('[?] 疑问')
    expect(surface.textContent).toContain('[!question]- 默认折叠\n正文')

    root.querySelectorAll('[class], [data-vrind-runtime-task-status], [data-vrind-runtime-task-label], [data-vrind-runtime-callout], [data-vrind-runtime-callout-fold], [data-vrind-runtime-callout-title], [data-vrind-runtime-callout-body], [aria-expanded]')
      .forEach((element) => {
        if (element === surface) return
        element.removeAttribute('class')
        Array.from(element.attributes).forEach((attribute) => {
          if (attribute.name.startsWith('data-vrind-runtime') || attribute.name === 'aria-expanded') {
            element.removeAttribute(attribute.name)
          }
        })
      })
    expect(surface.innerHTML).toBe(sourceHtml)
  })

  it('uses the same runtime annotations in IR mode', () => {
    const root = createRoot('<div class="vditor-ir"><ul><li>[/] 进行中</li></ul><blockquote><p>[!info] 信息\n内容</p></blockquote></div>')

    decorateRuntimeMarkdownFeatures(root)

    expect(root.querySelector('.vditor-ir .vrind-runtime-task')).not.toBeNull()
    expect(root.querySelector('.vditor-ir .vrind-runtime-callout')?.getAttribute('data-vrind-runtime-callout')).toBe('info')
  })
})
