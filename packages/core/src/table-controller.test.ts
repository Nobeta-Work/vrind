import { afterEach, describe, expect, it, vi } from 'vitest'

import { createVrindTableController } from './table-controller'

function setup(): {
  editor: HTMLElement
  root: HTMLElement
  table: HTMLTableElement
  onChange: ReturnType<typeof vi.fn>
  destroy: () => void
} {
  document.body.innerHTML = `
    <div id="root">
      <div id="editor">
        <table>
          <thead><tr><th>A</th><th>B</th></tr></thead>
          <tbody>
            <tr><td>1</td><td>2</td></tr>
            <tr><td>3</td><td>4</td></tr>
          </tbody>
        </table>
      </div>
    </div>`
  const editor = document.querySelector<HTMLElement>('#editor')!
  const root = document.querySelector<HTMLElement>('#root')!
  const table = document.querySelector<HTMLTableElement>('table')!
  const onChange = vi.fn()
  const controller = createVrindTableController({ editor, overlayRoot: root, onChange })
  return { editor, root, table, onChange, destroy: () => controller.destroy() }
}

function drag(from: Element, to: Element): void {
  from.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }))
  to.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
  document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('createVrindTableController', () => {
  it('selects a rectangular range and deletes every covered body row', () => {
    const { table, root, onChange, destroy } = setup()
    drag(table.rows[1]!.cells[0]!, table.rows[2]!.cells[1]!)

    expect(root.querySelectorAll('.vrind-table-cell--selected')).toHaveLength(4)
    table.rows[1]!.cells[0]!.dispatchEvent(new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
    }))
    root.querySelector<HTMLButtonElement>('[data-action="delete-row"]')!.click()

    expect(table.rows).toHaveLength(1)
    expect(onChange).toHaveBeenCalledOnce()
    destroy()
  })

  it('copies a row and pastes it from the selected target cell', () => {
    const { table, root, onChange, destroy } = setup()
    drag(table.rows[0]!.cells[0]!, table.rows[0]!.cells[1]!)
    table.rows[0]!.cells[0]!.dispatchEvent(new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
    }))
    root.querySelector<HTMLButtonElement>('[data-action="copy"]')!.click()

    drag(table.rows[1]!.cells[0]!, table.rows[1]!.cells[0]!)
    table.rows[1]!.cells[0]!.dispatchEvent(new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
    }))
    root.querySelector<HTMLButtonElement>('[data-action="paste"]')!.click()

    expect(table.rows[1]!.cells[0]!.textContent).toBe('A')
    expect(table.rows[1]!.cells[1]!.textContent).toBe('B')
    expect(onChange).toHaveBeenCalledOnce()
    destroy()
  })

  it('shows edge handles and appends a row or column', () => {
    const { table, root, onChange, destroy } = setup()
    table.rows[2]!.cells[1]!.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    const rowHandle = root.querySelector<HTMLButtonElement>('.vrind-table-add--row')!
    expect(rowHandle.hidden).toBe(false)
    rowHandle.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))
    expect(table.rows).toHaveLength(4)

    table.rows[0]!.cells[1]!.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    const columnHandle = root.querySelector<HTMLButtonElement>('.vrind-table-add--column')!
    expect(columnHandle.hidden).toBe(false)
    columnHandle.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))
    expect(table.rows[0]!.cells).toHaveLength(3)
    expect(onChange).toHaveBeenCalledTimes(2)
    destroy()
  })
})
