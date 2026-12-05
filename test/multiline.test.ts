import type * as nbformat from '@jupyterlab/nbformat';
import { describe, expect, it } from 'vitest';
import { rejoinLines } from '../src/multiline';

describe('rejoinLines', () => {
  it('joins multiline strings without separators, as nbformat does', () => {
    const notebook: nbformat.INotebookContent = {
      nbformat: 4,
      nbformat_minor: 5,
      metadata: {},
      cells: [
        {
          cell_type: 'markdown',
          metadata: {},
          source: ['# A\n', 'b'],
          attachments: { 'a.png': { 'image/png': ['iVBOR', 'w0KG'] } }
        },
        {
          cell_type: 'code',
          metadata: {},
          execution_count: 1,
          source: ['x\n', 'y'],
          outputs: [
            { output_type: 'stream', name: 'stdout', text: ['one\n', 'two\n'] },
            {
              output_type: 'display_data',
              metadata: {},
              data: {
                'text/plain': ['a\n', 'b'],
                'application/json': ['kept', 'as is'],
                'application/vnd.custom+json': ['kept'],
                'text/vnd.custom+json': ['c', 'd']
              }
            },
            { output_type: 'error', ename: 'E', evalue: 'v', traceback: ['t1', 't2'] }
          ]
        }
      ]
    };
    rejoinLines(notebook);
    const [markdown, code] = notebook.cells as [nbformat.IMarkdownCell, nbformat.ICodeCell];
    expect(markdown.source).toBe('# A\nb');
    expect(markdown.attachments!['a.png']!['image/png']).toBe('iVBORw0KG');
    expect(code.source).toBe('x\ny');
    expect((code.outputs[0] as nbformat.IStream).text).toBe('one\ntwo\n');
    expect((code.outputs[1] as nbformat.IDisplayData).data).toEqual({
      'text/plain': 'a\nb',
      'application/json': ['kept', 'as is'],
      'application/vnd.custom+json': ['kept'],
      'text/vnd.custom+json': 'cd'
    });
    expect((code.outputs[2] as nbformat.IError).traceback).toEqual(['t1', 't2']);
  });
});
