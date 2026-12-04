import type * as nbformat from '@jupyterlab/nbformat';

export function joinSource(source: nbformat.MultilineString): string {
  return typeof source === 'string' ? source : source.join('');
}
