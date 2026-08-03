export interface VrindTableControllerOptions {
  editor: HTMLElement
  overlayRoot: HTMLElement
  onChange?: () => void
}

export interface VrindTableController {
  destroy(): void
}

interface CellPosition {
  row: number
  column: number
}

const selectedClass = 'vrind-table-cell--selected'
let memoryClipboard: string[][] | null = null

function getCell(target: EventTarget | null, editor: HTMLElement): HTMLTableCellElement | null {
  const element = target instanceof Element ? target : null
  const cell = element?.closest<HTMLTableCellElement>('th, td') ?? null
  return cell && editor.contains(cell) ? cell : null
}

function getPosition(cell: HTMLTableCellElement): CellPosition | null {
  const row = cell.parentElement as HTMLTableRowElement | null
  const table = cell.closest('table')
  if (!row || !table) return null
  return {
    row: Array.from(table.rows).indexOf(row),
    column: Array.from(row.cells).indexOf(cell),
  }
}

function cellText(cell: HTMLTableCellElement): string {
  return (cell.innerText || cell.textContent || '').replace(/\u200b/g, '').trim()
}

function writeCell(cell: HTMLTableCellElement, value: string): void {
  cell.textContent = value || ' '
}

function appendRow(table: HTMLTableElement): HTMLTableRowElement {
  const columnCount = Math.max(1, table.rows[0]?.cells.length ?? 1)
  const section = table.tBodies[0] ?? table.createTBody()
  const row = section.insertRow()
  for (let column = 0; column < columnCount; column += 1) {
    writeCell(row.insertCell(), '')
  }
  return row
}

function appendColumn(table: HTMLTableElement): void {
  Array.from(table.rows).forEach((row, rowIndex) => {
    const cell = rowIndex === 0 && table.tHead
      ? document.createElement('th')
      : document.createElement('td')
    writeCell(cell, '')
    row.append(cell)
  })
}

export function createVrindTableController(
  options: VrindTableControllerOptions,
): VrindTableController {
  const { editor, overlayRoot } = options
  const selected = new Set<HTMLTableCellElement>()
  let anchor: HTMLTableCellElement | null = null
  let dragging = false
  let activeTable: HTMLTableElement | null = null

  const rowHandle = document.createElement('button')
  rowHandle.type = 'button'
  rowHandle.className = 'vrind-table-add vrind-table-add--row'
  rowHandle.textContent = '+'
  rowHandle.setAttribute('aria-label', '新增行')

  const columnHandle = document.createElement('button')
  columnHandle.type = 'button'
  columnHandle.className = 'vrind-table-add vrind-table-add--column'
  columnHandle.textContent = '+'
  columnHandle.setAttribute('aria-label', '新增列')

  const contextMenu = document.createElement('div')
  contextMenu.className = 'vrind-table-context'
  contextMenu.hidden = true

  const actions = [
    ['copy', '复制'],
    ['paste', '粘贴'],
    ['delete-row', '删除行'],
    ['delete-column', '删除列'],
  ] as const
  actions.forEach(([action, label]) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.action = action
    button.textContent = label
    contextMenu.append(button)
  })

  rowHandle.hidden = true
  columnHandle.hidden = true
  overlayRoot.append(rowHandle, columnHandle, contextMenu)

  function emitChange(): void {
    options.onChange?.()
  }

  function clearSelection(): void {
    selected.forEach((cell) => cell.classList.remove(selectedClass))
    selected.clear()
  }

  function selectRange(start: HTMLTableCellElement, end: HTMLTableCellElement): void {
    const table = start.closest('table')
    if (!table || table !== end.closest('table')) return
    const from = getPosition(start)
    const to = getPosition(end)
    if (!from || !to) return

    clearSelection()
    const firstRow = Math.min(from.row, to.row)
    const lastRow = Math.max(from.row, to.row)
    const firstColumn = Math.min(from.column, to.column)
    const lastColumn = Math.max(from.column, to.column)
    for (let rowIndex = firstRow; rowIndex <= lastRow; rowIndex += 1) {
      const row = table.rows[rowIndex]
      if (!row) continue
      for (let columnIndex = firstColumn; columnIndex <= lastColumn; columnIndex += 1) {
        const cell = row.cells[columnIndex]
        if (!cell) continue
        selected.add(cell)
        cell.classList.add(selectedClass)
      }
    }
    activeTable = table
  }

  function hideHandles(): void {
    rowHandle.hidden = true
    columnHandle.hidden = true
  }

  function positionHandles(cell: HTMLTableCellElement): void {
    const table = cell.closest('table')
    const position = getPosition(cell)
    if (!table || !position) return

    const tableRect = table.getBoundingClientRect()
    const rootRect = overlayRoot.getBoundingClientRect()
    const isLastRow = position.row === table.rows.length - 1
    const isLastColumn = position.column === cell.parentElement!.children.length - 1
    activeTable = table

    rowHandle.hidden = !isLastRow
    columnHandle.hidden = !isLastColumn || isLastRow

    if (isLastRow) {
      rowHandle.style.left = `${tableRect.left - rootRect.left}px`
      rowHandle.style.top = `${tableRect.bottom - rootRect.top}px`
      rowHandle.style.width = `${tableRect.width}px`
    }
    if (isLastColumn && !isLastRow) {
      columnHandle.style.left = `${tableRect.right - rootRect.left}px`
      columnHandle.style.top = `${tableRect.top - rootRect.top}px`
      columnHandle.style.height = `${tableRect.height}px`
    }
  }

  function getSelectedMatrix(): string[][] | null {
    const table = activeTable
    if (!table || selected.size === 0) return null
    const positions = Array.from(selected)
      .map((cell) => ({ cell, position: getPosition(cell) }))
      .filter((item): item is { cell: HTMLTableCellElement; position: CellPosition } => !!item.position)
    if (positions.length === 0) return null
    const firstRow = Math.min(...positions.map(({ position }) => position.row))
    const lastRow = Math.max(...positions.map(({ position }) => position.row))
    const firstColumn = Math.min(...positions.map(({ position }) => position.column))
    const lastColumn = Math.max(...positions.map(({ position }) => position.column))

    const matrix: string[][] = []
    for (let rowIndex = firstRow; rowIndex <= lastRow; rowIndex += 1) {
      const row: string[] = []
      for (let columnIndex = firstColumn; columnIndex <= lastColumn; columnIndex += 1) {
        const cell = table.rows[rowIndex]?.cells[columnIndex]
        row.push(cell ? cellText(cell) : '')
      }
      matrix.push(row)
    }
    return matrix
  }

  function serialize(matrix: string[][]): string {
    return matrix.map((row) => row.join('\t')).join('\n')
  }

  function parse(value: string): string[][] {
    return value.replace(/\r/g, '').split('\n').map((row) => row.split('\t'))
  }

  function copySelection(clipboard?: DataTransfer | null): void {
    const matrix = getSelectedMatrix()
    if (!matrix) return
    memoryClipboard = matrix
    const value = serialize(matrix)
    clipboard?.setData('text/plain', value)
    void navigator.clipboard?.writeText(value).catch(() => undefined)
    updatePasteState()
  }

  function pasteMatrix(matrix: string[][]): void {
    const selectedWithPositions = Array.from(selected)
      .map((cell) => ({ cell, position: getPosition(cell) }))
      .filter((item): item is { cell: HTMLTableCellElement; position: CellPosition } => !!item.position)
      .sort((left, right) =>
        left.position.row - right.position.row
        || left.position.column - right.position.column
      )
    const start = selectedWithPositions[0]?.cell ?? anchor
    const table = start?.closest('table')
    const position = start ? getPosition(start) : null
    if (!table || !position || matrix.length === 0) return

    const width = Math.max(...matrix.map((row) => row.length))
    while (table.rows.length < position.row + matrix.length) appendRow(table)
    while ((table.rows[0]?.cells.length ?? 0) < position.column + width) appendColumn(table)

    matrix.forEach((row, rowOffset) => {
      row.forEach((value, columnOffset) => {
        const cell = table.rows[position.row + rowOffset]?.cells[position.column + columnOffset]
        if (cell) writeCell(cell, value)
      })
    })
    const end = table.rows[position.row + matrix.length - 1]
      ?.cells[position.column + width - 1]
    if (end) selectRange(start!, end)
    emitChange()
  }

  function deleteRows(): void {
    const table = activeTable
    if (!table) return
    const rowIndexes = Array.from(selected)
      .map((cell) => getPosition(cell)?.row)
      .filter((row): row is number => row !== undefined && row > 0)
    const uniqueRows = Array.from(new Set(rowIndexes)).sort((a, b) => b - a)
    uniqueRows.forEach((row) => table.rows[row]?.remove())
    if (uniqueRows.length) {
      clearSelection()
      hideHandles()
      emitChange()
    }
  }

  function deleteColumns(): void {
    const table = activeTable
    const columnCount = table?.rows[0]?.cells.length ?? 0
    if (!table || columnCount <= 1) return
    const columns = Array.from(selected)
      .map((cell) => getPosition(cell)?.column)
      .filter((column): column is number => column !== undefined)
    const uniqueColumns = Array.from(new Set(columns)).sort((a, b) => b - a)
    if (uniqueColumns.length >= columnCount) uniqueColumns.splice(uniqueColumns.length - 1, 1)
    Array.from(table.rows).forEach((row) => {
      uniqueColumns.forEach((column) => row.cells[column]?.remove())
    })
    if (uniqueColumns.length) {
      clearSelection()
      hideHandles()
      emitChange()
    }
  }

  function updatePasteState(): void {
    const paste = contextMenu.querySelector<HTMLButtonElement>('[data-action="paste"]')
    if (paste) paste.disabled = !memoryClipboard || selected.size === 0
  }

  function hideContextMenu(): void {
    contextMenu.hidden = true
  }

  const onMouseDown = (event: MouseEvent): void => {
    if (event.button !== 0) return
    const cell = getCell(event.target, editor)
    if (!cell) return
    dragging = true
    anchor = cell
    selectRange(cell, cell)
    positionHandles(cell)
  }

  const onMouseOver = (event: MouseEvent): void => {
    const cell = getCell(event.target, editor)
    if (!cell) return
    positionHandles(cell)
    if (dragging && anchor) {
      event.preventDefault()
      selectRange(anchor, cell)
    }
  }

  const onMouseUp = (): void => {
    dragging = false
  }

  const onFocusIn = (event: FocusEvent): void => {
    const cell = getCell(event.target, editor)
    if (cell) positionHandles(cell)
  }

  const onMouseLeave = (event: MouseEvent): void => {
    const next = event.relatedTarget as Node | null
    if (next && (rowHandle.contains(next) || columnHandle.contains(next))) return
    if (!dragging) hideHandles()
  }

  const onContextMenu = (event: MouseEvent): void => {
    const cell = getCell(event.target, editor)
    if (!cell) return
    event.preventDefault()
    if (!selected.has(cell)) {
      anchor = cell
      selectRange(cell, cell)
    }
    const rootRect = overlayRoot.getBoundingClientRect()
    contextMenu.style.left = `${event.clientX - rootRect.left}px`
    contextMenu.style.top = `${event.clientY - rootRect.top}px`
    updatePasteState()
    contextMenu.hidden = false
  }

  const onCopy = (event: ClipboardEvent): void => {
    if (selected.size === 0) return
    event.preventDefault()
    copySelection(event.clipboardData)
  }

  const onPaste = (event: ClipboardEvent): void => {
    if (selected.size === 0) return
    const value = event.clipboardData?.getData('text/plain')
    const matrix = value ? parse(value) : memoryClipboard
    if (!matrix) return
    event.preventDefault()
    pasteMatrix(matrix)
  }

  const onContextAction = (event: MouseEvent): void => {
    const button = (event.target as Element | null)?.closest<HTMLButtonElement>('button[data-action]')
    if (!button || button.disabled) return
    switch (button.dataset.action) {
      case 'copy': copySelection(); break
      case 'paste': if (memoryClipboard) pasteMatrix(memoryClipboard); break
      case 'delete-row': deleteRows(); break
      case 'delete-column': deleteColumns(); break
    }
    hideContextMenu()
  }

  const onDocumentMouseDown = (event: MouseEvent): void => {
    if (!contextMenu.contains(event.target as Node)) hideContextMenu()
  }

  const onAddRow = (event: MouseEvent): void => {
    event.preventDefault()
    if (!activeTable) return
    const row = appendRow(activeTable)
    const cell = row.cells[0]
    if (cell) {
      anchor = cell
      selectRange(cell, cell)
      positionHandles(cell)
    }
    emitChange()
  }

  const onAddColumn = (event: MouseEvent): void => {
    event.preventDefault()
    if (!activeTable) return
    appendColumn(activeTable)
    const row = activeTable.rows[0]
    const cell = row?.cells[row.cells.length - 1]
    if (cell) {
      anchor = cell
      selectRange(cell, cell)
      positionHandles(cell)
    }
    emitChange()
  }

  editor.addEventListener('mousedown', onMouseDown)
  editor.addEventListener('mouseover', onMouseOver)
  editor.addEventListener('focusin', onFocusIn)
  editor.addEventListener('mouseleave', onMouseLeave)
  editor.addEventListener('contextmenu', onContextMenu)
  editor.addEventListener('copy', onCopy)
  editor.addEventListener('paste', onPaste)
  document.addEventListener('mouseup', onMouseUp)
  document.addEventListener('mousedown', onDocumentMouseDown)
  contextMenu.addEventListener('click', onContextAction)
  rowHandle.addEventListener('mousedown', onAddRow)
  columnHandle.addEventListener('mousedown', onAddColumn)

  return {
    destroy(): void {
      editor.removeEventListener('mousedown', onMouseDown)
      editor.removeEventListener('mouseover', onMouseOver)
      editor.removeEventListener('focusin', onFocusIn)
      editor.removeEventListener('mouseleave', onMouseLeave)
      editor.removeEventListener('contextmenu', onContextMenu)
      editor.removeEventListener('copy', onCopy)
      editor.removeEventListener('paste', onPaste)
      document.removeEventListener('mouseup', onMouseUp)
      document.removeEventListener('mousedown', onDocumentMouseDown)
      contextMenu.removeEventListener('click', onContextAction)
      rowHandle.removeEventListener('mousedown', onAddRow)
      columnHandle.removeEventListener('mousedown', onAddColumn)
      clearSelection()
      rowHandle.remove()
      columnHandle.remove()
      contextMenu.remove()
    },
  }
}
