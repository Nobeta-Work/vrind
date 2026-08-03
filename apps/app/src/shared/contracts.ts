export const desktopChannels = {
  openMarkdown: 'vrind:file:open-markdown',
  saveMarkdown: 'vrind:file:save-markdown',
} as const

export interface OpenMarkdownResult {
  canceled: boolean
  path?: string
  content?: string
}

export interface SaveMarkdownRequest {
  path?: string
  content: string
}

export interface SaveMarkdownResult {
  canceled: boolean
  path?: string
}

export interface VrindDesktopApi {
  openMarkdown(): Promise<OpenMarkdownResult>
  saveMarkdown(request: SaveMarkdownRequest): Promise<SaveMarkdownResult>
}
