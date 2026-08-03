import { contextBridge, ipcRenderer } from 'electron'

import {
  desktopChannels,
  type SaveMarkdownRequest,
  type VrindDesktopApi,
} from '../shared/contracts'

const api: VrindDesktopApi = {
  openMarkdown: () => ipcRenderer.invoke(desktopChannels.openMarkdown),
  saveMarkdown: (request: SaveMarkdownRequest) =>
    ipcRenderer.invoke(desktopChannels.saveMarkdown, request),
}

contextBridge.exposeInMainWorld('vrindDesktop', api)
