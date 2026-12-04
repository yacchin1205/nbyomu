import type * as nbformat from '@jupyterlab/nbformat';
import { joinSource } from './source-text';

// The classes JupyterLab's notebook widget puts on selected cells.
const ACTIVE_CLASS = 'jp-mod-active';
const SELECTED_CLASS = 'jp-mod-selected';
const OTHER_SELECTED_CLASS = 'jp-mod-multiSelected';

/**
 * The cells as JupyterLab copies them: `cell.model.toJSON()` without
 * `metadata.deletable`, written to the system clipboard as JSON text.
 * JupyterLab with `useSystemClipboardForCells` pastes this text as cells.
 */
export function cellsToClipboardText(cells: nbformat.ICell[]): string {
  return JSON.stringify(
    cells.map(cell => {
      const copy = structuredClone(cell);
      copy.source = joinSource(cell.source);
      delete copy.metadata.deletable;
      return copy;
    })
  );
}

function hasTextSelection(): boolean {
  const selection = document.getSelection();
  return selection !== null && !selection.isCollapsed;
}

function isModified(event: KeyboardEvent): boolean {
  return event.ctrlKey || event.metaKey || event.altKey;
}

/**
 * Selection of a contiguous range of cells, operated as in JupyterLab's
 * command mode: click selects a cell, Shift+click extends the selection,
 * ArrowUp/ArrowDown (J/K) move it, Shift with them extends it, and C or
 * Ctrl/Cmd+C copies the selected cells.
 */
export class CellSelection {
  private anchor: number | null = null;
  private active: number | null = null;

  constructor(
    private readonly notebook: HTMLElement,
    private readonly cells: nbformat.ICell[],
    private readonly nodes: HTMLElement[],
    private readonly onCopied: (count: number) => void
  ) {
    if (cells.length !== nodes.length) {
      throw new Error(`${cells.length} cells but ${nodes.length} nodes`);
    }
    notebook.classList.add('jp-mod-commandMode');
    nodes.forEach((node, index) => {
      node.addEventListener('mousedown', event => {
        if (event.shiftKey && this.active !== null) {
          // Otherwise the browser extends a text selection across the cells.
          event.preventDefault();
          this.extendTo(index);
        } else {
          this.select(index);
        }
      });
    });
    document.addEventListener('keydown', event => this.onKeyDown(event));
    // Capture phase: with an empty selection CodeMirror would copy its line.
    document.addEventListener('copy', event => this.onCopy(event), true);
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (this.active === null || isModified(event)) {
      return;
    }
    if (event.target instanceof HTMLInputElement) {
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
      case 'j':
      case 'J':
        this.move(1, event.shiftKey);
        break;
      case 'ArrowUp':
      case 'k':
      case 'K':
        this.move(-1, event.shiftKey);
        break;
      case 'c':
        if (hasTextSelection()) {
          return;
        }
        void this.copyToClipboard();
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  private onCopy(event: ClipboardEvent): void {
    if (this.active === null || hasTextSelection()) {
      return;
    }
    event.clipboardData!.setData('text/plain', this.clipboardText());
    event.preventDefault();
    event.stopPropagation();
    this.copied();
  }

  private async copyToClipboard(): Promise<void> {
    await navigator.clipboard.writeText(this.clipboardText());
    this.copied();
  }

  private clipboardText(): string {
    const [start, end] = this.range();
    return cellsToClipboardText(this.cells.slice(start, end + 1));
  }

  private copied(): void {
    const [start, end] = this.range();
    this.onCopied(end - start + 1);
    // JupyterLab collapses the selection to the active cell after copying.
    this.select(this.active!);
  }

  private range(): [number, number] {
    return [Math.min(this.anchor!, this.active!), Math.max(this.anchor!, this.active!)];
  }

  private move(delta: number, extend: boolean): void {
    const index = Math.min(Math.max(this.active! + delta, 0), this.nodes.length - 1);
    if (extend) {
      this.extendTo(index);
    } else {
      this.select(index);
    }
    this.nodes[index].scrollIntoView({ block: 'nearest' });
  }

  private select(index: number): void {
    this.anchor = index;
    this.active = index;
    this.update();
  }

  private extendTo(index: number): void {
    this.active = index;
    this.update();
  }

  private update(): void {
    const [start, end] = this.range();
    this.nodes.forEach((node, index) => {
      node.classList.toggle(ACTIVE_CLASS, index === this.active);
      node.classList.toggle(SELECTED_CLASS, start <= index && index <= end);
      node.classList.remove(OTHER_SELECTED_CLASS);
    });
    if (start !== end) {
      this.nodes[this.active!].classList.add(OTHER_SELECTED_CLASS);
    }
  }
}
