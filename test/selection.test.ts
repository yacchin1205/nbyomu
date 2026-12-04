import type * as nbformat from '@jupyterlab/nbformat';
import { describe, expect, it } from 'vitest';
import { cellsToClipboardText } from '../src/selection';

describe('cellsToClipboardText', () => {
  const code: nbformat.ICodeCell = {
    cell_type: 'code',
    id: 'c1',
    metadata: { deletable: false, tags: ['x'] },
    execution_count: 1,
    source: ['a = 1\n', 'a'],
    outputs: [{ output_type: 'execute_result', execution_count: 1, metadata: {}, data: { 'text/plain': '1' } }]
  };
  const markdown: nbformat.IMarkdownCell = {
    cell_type: 'markdown',
    id: 'm1',
    metadata: {},
    source: '# Title'
  };

  it('writes the cells as a JSON array in the shape JupyterLab copies them', () => {
    expect(JSON.parse(cellsToClipboardText([code, markdown]))).toEqual([
      {
        cell_type: 'code',
        id: 'c1',
        metadata: { tags: ['x'] },
        execution_count: 1,
        source: 'a = 1\na',
        outputs: code.outputs
      },
      { cell_type: 'markdown', id: 'm1', metadata: {}, source: '# Title' }
    ]);
  });

  it('leaves the notebook cells unchanged', () => {
    cellsToClipboardText([code]);
    expect(code.metadata.deletable).toBe(false);
    expect(code.source).toEqual(['a = 1\n', 'a']);
  });
});
