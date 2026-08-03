/// <reference types="vite/client" />

import type { VrindDesktopApi } from '../shared/contracts'

declare global {
  interface Window {
    vrindDesktop: VrindDesktopApi
  }
}

export {}
