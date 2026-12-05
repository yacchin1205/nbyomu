import { describe, expect, it } from 'vitest';
import { t } from '../src/i18n';
import { resolveSource, specFromUrl } from '../src/source';

describe('resolveSource', () => {
  const options = { googleApiKey: 'KEY' };

  it('resolves a Google Drive file ID to the Drive API with the key', () => {
    const source = resolveSource('gd/1AbC_d-9', options);
    expect(source.fetchUrl.href).toBe(
      'https://www.googleapis.com/drive/v3/files/1AbC_d-9?alt=media&supportsAllDrives=true&key=KEY'
    );
    expect(source.pageUrl.href).toBe('https://drive.google.com/file/d/1AbC_d-9/view');
  });

  it('rejects a Google Drive file when no API key was configured', () => {
    expect(() => resolveSource('gd/1AbC', {})).toThrow(t('error.noApiKey'));
  });

  it('resolves a GitHub path to raw.githubusercontent.com', () => {
    const source = resolveSource('gh/owner/repo/main/dir/a b.ipynb', options);
    expect(source.fetchUrl.href).toBe(
      'https://raw.githubusercontent.com/owner/repo/main/dir/a%20b.ipynb'
    );
    expect(source.pageUrl).toEqual(source.fetchUrl);
  });

  it('keeps a URL as is, including its query and fragment', () => {
    expect(resolveSource('url/https://example.com/n.ipynb?x=1#y', options).fetchUrl.href).toBe(
      'https://example.com/n.ipynb?x=1#y'
    );
  });

  it.each([
    ['nothing', ''],
    ['an unknown type', 'xx/abc'],
    ['a Drive ID with other characters', 'gd/abc/def'],
    ['a GitHub path without a file', 'gh/owner/repo/main'],
    ['a non-HTTP URL', 'url/javascript:alert(1)']
  ])('rejects %s', (_, spec) => {
    expect(() => resolveSource(spec, options)).toThrow();
  });
});

describe('specFromUrl', () => {
  it.each([
    ['https://drive.google.com/file/d/1AbC/view?usp=sharing', 'gd/1AbC'],
    ['https://drive.google.com/open?id=1AbC', 'gd/1AbC'],
    ['https://drive.google.com/uc?export=download&id=1AbC', 'gd/1AbC'],
    ['https://drive.usercontent.google.com/download?id=1AbC&export=download', 'gd/1AbC'],
    ['https://github.com/o/r/blob/main/nb/a.ipynb', 'gh/o/r/main/nb/a.ipynb'],
    ['https://raw.githubusercontent.com/o/r/main/a.ipynb', 'gh/o/r/main/a.ipynb'],
    ['  https://example.com/a.ipynb  ', 'url/https://example.com/a.ipynb']
  ])('turns %s into %s', (input, spec) => {
    expect(specFromUrl(input)).toBe(spec);
  });

  it('rejects a Drive URL without a file ID', () => {
    expect(() => specFromUrl('https://drive.google.com/drive/my-drive')).toThrow();
  });

  it('rejects a GitHub URL that is not a file', () => {
    expect(() => specFromUrl('https://github.com/o/r')).toThrow();
  });
});
