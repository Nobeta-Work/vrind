<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, watch, onUnmounted } from 'vue'
import { codeSamples, documentHeadings, findBlocks, type VrindBlock } from '@nobeta/vrind-core'

const props = defineProps<{ root: HTMLElement | null; navigation: boolean }>()
const emit = defineEmits<{ insert: [markdown: string] }>()
const picker = ref<HTMLDialogElement>()
const input = ref<HTMLInputElement>()
const query = ref('')
const index = ref(0)
const results = computed(() => findBlocks(query.value))
const headings = shallowRef<ReturnType<typeof documentHeadings>>([])
const active = ref(-1)
const examples = shallowRef<ReturnType<typeof codeSamples>>([])
const mode = ref<'outline'|'sample'>('outline')
const copied = ref('')
async function copy(source: string) {
  try {
    await navigator.clipboard.writeText(source)
    copied.value = source
    setTimeout(() => { if (copied.value === source) copied.value = '' }, 1600)
  } catch {
    copied.value = ''
    const el = picker.value?.parentElement?.querySelector<HTMLElement>('.vrind-map .sample-code:focus-within code')
    if (el) window.getSelection()?.selectAllChildren(el)
  }
}
const selectedSamples = computed(() => {
  let i = active.value
  while (i >= 0) {
    const level = headings.value[i]?.level ?? 1
    let end = i + 1
    while (end < headings.value.length && headings.value[end]!.level > level) end++
    const rows = examples.value.filter(item => item.section >= i && item.section < end)
    if (rows.length) return rows
    do { i-- } while (i >= 0 && headings.value[i]!.level >= level)
  }
  return examples.value.filter(item => item.section === -1)
})
const outline = ref('')
const collapsed = ref(false)
let caret: Range | null = null
let updateTimer: number | undefined
let observer: MutationObserver | undefined
let animation = 0
function open() {
  const selection = window.getSelection()
  caret = selection?.rangeCount && props.root?.contains(selection.anchorNode)
    ? selection.getRangeAt(0).cloneRange() : null
  query.value = ''
  index.value = 0
  picker.value?.showModal()
  nextTick(() => input.value?.focus())
}
function choose(block?: VrindBlock) {
  if (!block) return
  picker.value?.close()
  if (caret && props.root?.contains(caret.startContainer)) {
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(caret)
  }
  emit('insert', block.markdown + '\n\n')
  caret = null
}
function step(delta: number) {
  const count = results.value.length
  if (!count) return
  index.value = (index.value + count + delta) % count
  nextTick(() => picker.value?.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'}))
}
function track() {
  if (animation) return
  animation = requestAnimationFrame(() => {
    animation = 0
    const boundary = props.root?.querySelector('.vditor-toolbar')?.getBoundingClientRect().bottom || 0
    let current = -1
    headings.value.forEach(({element}, i) => {
      if (element.getBoundingClientRect().top <= Math.max(112, boundary + 65)) current = i
    })
    active.value = current
  })
}
function refresh() {
  if (!props.root || !props.navigation) return
  const bodies = props.root.querySelectorAll<HTMLElement>('.vditor-wysiwyg, .vditor-ir, .vditor-preview')
  const body = Array.from(bodies).find(el => el.getClientRects().length > 0)
  headings.value = body ? documentHeadings(body) : []
  examples.value = body ? codeSamples(body, headings.value) : []
  if (!examples.value.length) mode.value = 'outline'
  track()
}
function schedule() {
  window.clearTimeout(updateTimer)
  updateTimer = window.setTimeout(refresh, 150)
}
function dispose() {
  observer?.disconnect()
  window.clearTimeout(updateTimer)
  cancelAnimationFrame(animation)
  animation = 0
  document.removeEventListener('scroll', track, true)
}
watch([() => props.root, () => props.navigation], ([root, enabled]) => {
  dispose()
  if (!enabled || !root) return
  observer = new MutationObserver(schedule)
  observer.observe(root, {subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden']})
  document.addEventListener('scroll', track, {capture:true, passive:true})
  schedule()
}, {immediate:true})
onUnmounted(dispose)
defineExpose({ open, refresh })
</script>
<template>
  <aside v-if="navigation" class="vrind-map" :class="{ folded: collapsed }">
    <button class="vrind-map-title" type="button" :aria-expanded="!collapsed" @click="collapsed = !collapsed">
      <span v-show="!collapsed">{{ mode==='outline'?'本文大纲':'本节代码' }}</span>{{ collapsed ? '‹' : '›' }}
    </button>
    <div v-if="!collapsed && examples.length" class="map-tabs">
      <button type="button" :aria-pressed="mode==='outline'" @click="mode='outline'">大纲</button>
      <button type="button" :aria-pressed="mode==='sample'" @click="mode='sample'">代码</button>
    </div>
    <template v-if="!collapsed && mode==='sample'">
      <small v-if="!selectedSamples.length">本节暂无示例</small>
      <section v-for="(sample,i) in selectedSamples" :key="i" class="sample-code">
        <header>
          <button type="button" title="定位到正文" @click="sample.element.scrollIntoView({block:'center'})">{{sample.language}} ↗</button>
          <button type="button" @click="copy(sample.source)">{{sample.source===copied?'已复制':'复制'}}</button>
        </header>
        <pre><code>{{sample.source}}</code></pre>
      </section>
    </template>
    <template v-else-if="!collapsed">
      <input v-if="headings.length>6 || outline" v-model="outline" type="search" aria-label="筛选标题" placeholder="筛选标题" />
      <small v-if="!headings.length">添加标题后在这里导航</small>
      <template v-for="(h,i) in headings" :key="i">
        <button v-show="h.label.toLowerCase().includes(outline.toLowerCase())" type="button" :class="{ active:i===active }"
          :style="{paddingLeft:(9+10*(h.level-1))+'px'}" :title="h.label"
          @click="h.element.scrollIntoView({block:'start'})">{{h.label}}</button>
      </template>
    </template>
  </aside>
  <dialog ref="picker" class="vrind-picker" aria-label="插入内容块" @click.self="picker?.close()"
    @keydown.down.prevent="step(1)" @keydown.up.prevent="step(-1)">
    <div>
      <input ref="input" v-model="query" type="search" placeholder="插入内容块，试试 API、公式或 HTML" aria-label="搜索内容块"
        @input="index=0" @keydown.enter.prevent="!$event.isComposing && choose(results[index])" />
      <div role="listbox">
        <button v-for="(block,i) in results" :key="block.id" type="button" role="option"
          :aria-selected="index===i" @click="choose(block)" @pointermove="index=i">
          <span>{{block.label}}</span><small>{{block.hint}}</small>
        </button>
        <small v-if="!results.length">没有匹配的内容块</small>
      </div>
      <footer>↑ ↓ 选择　 Enter 插入　 Esc 返回</footer>
    </div>
  </dialog>
</template>
