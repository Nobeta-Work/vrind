import { describe, it, expect } from 'vitest'
import { findBlocks, documentHeadings, codeSamples } from './blocks'

describe('writing blocks', () => {
  it('looks up technical templates and produces static HTML', () => {
    expect(findBlocks('api')[0]?.markdown).toContain('```json')
    expect(findBlocks('时序')[0]?.markdown).toContain('sequenceDiagram')
    expect(findBlocks('div')[0]?.markdown).toMatch(/^<div>.*<\/div>$/)
    expect(findBlocks('missing')).toEqual([])
  })
  it('keeps duplicate headings attached to the correct instance', () => {
    const el = document.createElement('div')
    el.innerHTML = '<h1>Intro</h1><h2>API</h2><h2>API</h2><div class="vditor-ir__preview"><h3>Preview</h3></div>'
    const headings = documentHeadings(el)
    expect(headings.map(h => h.level)).toEqual([1,2,2])
    expect(headings[2]?.element).toBe(el.children[2])
  })
})

it('indexes original code by section, including untitled preambles', () => {
  const el = document.createElement('div')
  el.innerHTML = '<pre><code>setup</code></pre><h2>响应</h2><pre><code class="language-json">{}</code></pre>' +
    '<div class="vditor-ir__preview"><pre><code>duplicate</code></pre></div>'
  expect(codeSamples(el).map(({section,language,source})=>[section,language,source]))
    .toEqual([[-1,'text','setup'],[0,'json','{}']])
})
