import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { app, BrowserWindow, dialog, ipcMain } from 'electron'

import {
  desktopChannels,
  type OpenMarkdownResult,
  type SaveMarkdownRequest,
  type SaveMarkdownResult,
} from '../shared/contracts'

declare const MAIN_WINDOW_VITE_DEV_SERVER_URL: string | undefined
declare const MAIN_WINDOW_VITE_NAME: string

const markdownFilters = [
  { name: 'Markdown', extensions: ['md', 'markdown', 'mdown', 'mkd'] },
  { name: 'Text', extensions: ['txt'] },
]

function registerFileHandlers(): void {
  ipcMain.handle(desktopChannels.openMarkdown, async (): Promise<OpenMarkdownResult> => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: markdownFilters,
    })
    const selectedPath = result.filePaths[0]
    if (result.canceled || !selectedPath) return { canceled: true }

    return {
      canceled: false,
      path: selectedPath,
      content: await readFile(selectedPath, 'utf8'),
    }
  })

  ipcMain.handle(
    desktopChannels.saveMarkdown,
    async (_event, request: SaveMarkdownRequest): Promise<SaveMarkdownResult> => {
      let targetPath = request.path
      if (!targetPath) {
        const result = await dialog.showSaveDialog({
          defaultPath: 'Untitled.md',
          filters: markdownFilters,
        })
        if (result.canceled || !result.filePath) return { canceled: true }
        targetPath = result.filePath
      }

      await writeFile(targetPath, request.content, 'utf8')
      return { canceled: false, path: targetPath }
    },
  )
}

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 760,
    minHeight: 520,
    show: false,
    backgroundColor: '#0f1115',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  mainWindow.webContents.on('will-navigate', (event) => event.preventDefault())
  mainWindow.once('ready-to-show', () => mainWindow.show())

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    void mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL)
  } else {
    void mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    )
  }
}

app.whenReady().then(() => {
  registerFileHandlers()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
