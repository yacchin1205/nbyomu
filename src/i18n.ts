const en = {
  'home.description':
    'View a Jupyter notebook that can be reached by URL in a dedicated viewer.',
  'home.open': 'Open',
  'home.supported':
    'Supported: Google Drive files shared with “Anyone with the link”, GitHub files, and any URL that allows cross-origin reads.',
  loading: 'Loading…',
  'source.open': 'Open the original in a new window',
  'link.copy': 'Copy link',
  'link.copyTitle': 'Copy the link to this page to share it',
  'link.copied': 'Copied the link',
  'copied.one': 'Copied {count} cell',
  'copied.other': 'Copied {count} cells',
  'output.expand': 'Expand Output',
  'output.collapse': 'Collapse Output',
  'error.fetch': 'Failed to fetch {url}. The server may not allow cross-origin reads.',
  'error.fetchStatus': 'Failed to fetch {url}: {status}',
  'error.invalidSource': 'Invalid source: {spec}',
  'error.unknownSourceType': 'Unknown source type: {kind}',
  'error.invalidDriveId': 'Invalid Google Drive file ID: {id}',
  'error.noApiKey':
    'Google Drive is not available: this site was built without a Google API key.',
  'error.invalidGitHubPath': 'Invalid GitHub path: {path}',
  'error.unsupportedScheme': 'Unsupported URL scheme: {scheme}',
  'error.noDriveId': 'No file ID in the Google Drive URL: {url}',
  'error.notGitHubFile': 'Not a GitHub file URL: {url}',
  'error.unsupportedNbformat': 'Unsupported nbformat: {version}'
} as const;

const ja: Record<keyof typeof en, string> = {
  'home.description':
    'URLで参照可能なJupyter Notebookを専用ビューで閲覧できます。',
  'home.open': '開く',
  'home.supported':
    '対応: 「リンクを知っている全員」に共有したGoogle Driveのファイル、GitHubのファイル、クロスオリジンでの読み込みを許可したURL。',
  loading: '読み込み中…',
  'source.open': '元のファイルを新しいウィンドウで開く',
  'link.copy': 'リンクをコピー',
  'link.copyTitle': '共有用にこのページのリンクをコピー',
  'link.copied': 'リンクをコピーしました',
  'copied.one': '{count}セルをコピーしました',
  'copied.other': '{count}セルをコピーしました',
  'output.expand': '出力を展開',
  'output.collapse': '出力を折りたたむ',
  'error.fetch':
    '{url} を取得できませんでした。サーバがクロスオリジンでの読み込みを許可していない可能性があります。',
  'error.fetchStatus': '{url} を取得できませんでした: {status}',
  'error.invalidSource': '指定が不正です: {spec}',
  'error.unknownSourceType': '未知の指定の種類です: {kind}',
  'error.invalidDriveId': 'Google DriveのファイルIDが不正です: {id}',
  'error.noApiKey':
    'Google Driveは利用できません: このサイトはGoogle APIキーなしでビルドされています。',
  'error.invalidGitHubPath': 'GitHubのパスが不正です: {path}',
  'error.unsupportedScheme': '未対応のURLスキームです: {scheme}',
  'error.noDriveId': 'Google DriveのURLにファイルIDがありません: {url}',
  'error.notGitHubFile': 'GitHubのファイルのURLではありません: {url}',
  'error.unsupportedNbformat': '未対応のnbformatです: {version}'
};

const messages = { en, ja };

type Language = keyof typeof messages;
export type MessageKey = keyof typeof en;

/** The first of the browser's preferred languages that nbyomu has. */
export const language: Language =
  navigator.languages
    .map(tag => tag.split('-')[0].toLowerCase())
    .find((tag): tag is Language => tag in messages) ?? 'en';

export function t(key: MessageKey, params: Record<string, string | number> = {}): string {
  return messages[language][key].replace(/\{(\w+)\}/g, (_, name: string) => {
    if (!(name in params)) {
      throw new Error(`Missing parameter ${name} for ${key}`);
    }
    return String(params[name]);
  });
}

/** Translate the text (`data-i18n`) and titles (`data-i18n-title`) of the page. */
export function translatePage(): void {
  document.documentElement.lang = language;
  for (const element of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    element.textContent = t(element.dataset.i18n as MessageKey);
  }
  for (const element of document.querySelectorAll<HTMLElement>('[data-i18n-title]')) {
    element.title = t(element.dataset.i18nTitle as MessageKey);
  }
}
