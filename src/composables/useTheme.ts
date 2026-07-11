import { ref, watchEffect } from 'vue'

const isDark = ref(false)

export function useTheme() {
  // 初始化时从系统偏好读取
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  isDark.value = mq.matches

  const handler = (e: MediaQueryListEvent) => {
    isDark.value = e.matches
  }
  mq.addEventListener('change', handler)

  // 监听变化以更新 html 类名和 color-scheme
  watchEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', isDark.value)
    root.style.colorScheme = isDark.value ? 'dark' : 'light'
  })

  return { isDark }
}