import { onMounted, onUnmounted, ref, type Ref } from 'vue'

export function usePreferredDark(): Ref<boolean> {
  const isDark = ref(false)
  let mediaQuery: MediaQueryList | undefined

  const update = (event?: MediaQueryListEvent): void => {
    isDark.value = event?.matches ?? mediaQuery?.matches ?? false
  }

  onMounted(() => {
    mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    update()
    mediaQuery.addEventListener('change', update)
  })

  onUnmounted(() => {
    mediaQuery?.removeEventListener('change', update)
    mediaQuery = undefined
  })

  return isDark
}
