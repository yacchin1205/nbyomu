import { t } from './i18n';

const DRIVE_FILES_API = 'https://www.googleapis.com/drive/v3/files/';
const GITHUB_RAW = 'https://raw.githubusercontent.com/';

export interface Source {
  /** Where to fetch the notebook JSON from. */
  fetchUrl: URL;
  /** Where a person can see the notebook at its origin. */
  pageUrl: URL;
}

export interface SourceOptions {
  /**
   * A Google API key allowed to call the Drive API. Drive's download URLs
   * refuse cross-site requests from browsers; only the Drive API serves
   * public files to them, and it needs a key.
   */
  googleApiKey?: string;
}

/**
 * Resolve a source spec (the location hash without `#`).
 *
 * - `gd/<fileId>`: a Google Drive file shared with "Anyone with the link"
 * - `gh/<owner>/<repo>/<ref>/<path>`: a file on GitHub
 * - `url/<url>`: any URL that allows cross-origin reads
 */
export function resolveSource(spec: string, options: SourceOptions): Source {
  const slash = spec.indexOf('/');
  if (slash < 0) {
    throw new Error(t('error.invalidSource', { spec }));
  }
  const kind = spec.slice(0, slash);
  const rest = spec.slice(slash + 1);
  switch (kind) {
    case 'gd': {
      if (!/^[\w-]+$/.test(rest)) {
        throw new Error(t('error.invalidDriveId', { id: rest }));
      }
      if (!options.googleApiKey) {
        throw new Error(t('error.noApiKey'));
      }
      const fetchUrl = new URL(rest, DRIVE_FILES_API);
      fetchUrl.searchParams.set('alt', 'media');
      // Without it the API reports files in shared drives as not found.
      fetchUrl.searchParams.set('supportsAllDrives', 'true');
      fetchUrl.searchParams.set('key', options.googleApiKey);
      return { fetchUrl, pageUrl: new URL(`https://drive.google.com/file/d/${rest}/view`) };
    }
    case 'gh': {
      if (rest.split('/').filter(Boolean).length < 4) {
        throw new Error(t('error.invalidGitHubPath', { path: rest }));
      }
      const url = new URL(rest, GITHUB_RAW);
      return { fetchUrl: url, pageUrl: url };
    }
    case 'url': {
      const url = new URL(rest);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') {
        throw new Error(t('error.unsupportedScheme', { scheme: url.protocol }));
      }
      return { fetchUrl: url, pageUrl: url };
    }
    default:
      throw new Error(t('error.unknownSourceType', { kind }));
  }
}

/**
 * Turn a URL a person would paste (a Drive share link, a GitHub page, ...)
 * into a source spec.
 */
export function specFromUrl(input: string): string {
  const url = new URL(input.trim());
  switch (url.hostname) {
    case 'drive.google.com': {
      const match = /^\/file\/d\/([\w-]+)/.exec(url.pathname);
      const id = match ? match[1] : url.searchParams.get('id');
      if (!id) {
        throw new Error(t('error.noDriveId', { url: input }));
      }
      return `gd/${id}`;
    }
    case 'drive.usercontent.google.com': {
      const id = url.searchParams.get('id');
      if (!id) {
        throw new Error(t('error.noDriveId', { url: input }));
      }
      return `gd/${id}`;
    }
    case 'github.com': {
      const match = /^\/([^/]+)\/([^/]+)\/blob\/(.+)$/.exec(url.pathname);
      if (!match) {
        throw new Error(t('error.notGitHubFile', { url: input }));
      }
      return `gh/${match[1]}/${match[2]}/${match[3]}`;
    }
    case 'raw.githubusercontent.com':
      return `gh${url.pathname}`;
    default:
      return `url/${url.href}`;
  }
}
