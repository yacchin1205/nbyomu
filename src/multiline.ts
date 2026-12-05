import type * as nbformat from '@jupyterlab/nbformat';

export function joinSource(source: nbformat.MultilineString): string {
  return typeof source === 'string' ? source : source.join('');
}

function isJsonMimeType(mimeType: string): boolean {
  return (
    mimeType === 'application/json' ||
    (mimeType.startsWith('application/') && mimeType.endsWith('+json'))
  );
}

function rejoinMimeBundle(bundle: nbformat.IMimeBundle): void {
  for (const [mimeType, value] of Object.entries(bundle)) {
    if (
      !isJsonMimeType(mimeType) &&
      Array.isArray(value) &&
      value.every(line => typeof line === 'string')
    ) {
      bundle[mimeType] = (value as string[]).join('');
    }
  }
}

/**
 * Join the multiline strings of a notebook in place, as nbformat's
 * `rejoin_lines` does when the Jupyter server reads a notebook for
 * JupyterLab. JupyterLab's models expect joined strings: OutputAreaModel
 * joins a stream text array with newlines, doubling them.
 */
export function rejoinLines(notebook: nbformat.INotebookContent): void {
  for (const cell of notebook.cells) {
    cell.source = joinSource(cell.source);
    const attachments = (cell as nbformat.IMarkdownCell).attachments;
    if (attachments) {
      for (const bundle of Object.values(attachments)) {
        rejoinMimeBundle(bundle!);
      }
    }
    if (cell.cell_type !== 'code') {
      continue;
    }
    for (const output of (cell as nbformat.ICodeCell).outputs) {
      if (output.output_type === 'execute_result' || output.output_type === 'display_data') {
        rejoinMimeBundle((output as nbformat.IDisplayData).data);
      } else if (output.output_type === 'stream') {
        (output as nbformat.IStream).text = joinSource((output as nbformat.IStream).text);
      }
    }
  }
}
