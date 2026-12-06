import '@jupyterlab/theme-light-extension/style/variables.css';
import '@jupyterlab/theme-light-extension/style/theme.css';
import '@jupyterlab/notebook/style/index.css';
import '@jupyterlab/mathjax-extension/style/index.css';
import './style.css';

import type * as nbformat from '@jupyterlab/nbformat';
import { launchIcon, linkIcon } from '@jupyterlab/ui-components';
import { language, t, translatePage } from './i18n';
import { rejoinLines } from './multiline';
import { renderNotebook } from './notebook';
import { CellSelection } from './selection';
import { resolveSource, specFromUrl } from './source';
import { renderToc } from './toc';

const notebookHost = document.getElementById('notebook')!;
const tocHost = document.getElementById('toc')!;
const sourceLink = document.getElementById('source-link') as HTMLAnchorElement;
const sourceUrl = document.getElementById('source-url')!;
const message = document.getElementById('message')!;
const toast = document.getElementById('toast')!;
const copyLink = document.getElementById('copy-link')!;
const form = document.getElementById('open-form') as HTMLFormElement;
const input = document.getElementById('open-input') as HTMLInputElement;

translatePage();

function showToast(text: string): void {
  toast.textContent = text;
  toast.classList.add('nbyomu-mod-visible');
  setTimeout(() => toast.classList.remove('nbyomu-mod-visible'), 1500);
}

copyLink.prepend(linkIcon.element({ className: 'nbyomu-HeaderButton-icon' }));
copyLink.addEventListener('click', async () => {
  await navigator.clipboard.writeText(location.href);
  showToast(t('link.copied'));
});

function showError(error: unknown): never {
  message.textContent = String(error);
  throw error;
}

form.addEventListener('submit', event => {
  event.preventDefault();
  try {
    location.hash = specFromUrl(input.value);
  } catch (error) {
    showError(error);
  }
});

window.addEventListener('hashchange', () => {
  // Each notebook gets a fresh page: Lumino widgets and CodeMirror
  // editors of the previous one are discarded with it.
  location.reload();
});

async function load(spec: string): Promise<void> {
  const { fetchUrl, pageUrl } = resolveSource(spec, {
    googleApiKey: import.meta.env.VITE_GOOGLE_API_KEY
  });
  sourceLink.href = pageUrl.href;
  sourceUrl.textContent = pageUrl.href;
  sourceLink.prepend(launchIcon.element({ className: 'nbyomu-HeaderButton-icon' }));
  message.textContent = t('loading');
  // Errors name pageUrl: fetchUrl may carry the API key.
  const response = await fetch(fetchUrl).catch((error: unknown) => {
    // The browser hides why a request failed; CORS is the usual cause here.
    throw new Error(t('error.fetch', { url: pageUrl.href }), { cause: error });
  });
  if (!response.ok) {
    throw new Error(
      t('error.fetchStatus', {
        url: pageUrl.href,
        status: `${response.status} ${response.statusText}`
      }) +
        '\n' +
        (await response.text())
    );
  }
  const notebook = (await response.json()) as nbformat.INotebookContent;
  rejoinLines(notebook);
  message.textContent = '';
  const nodes = await renderNotebook(notebook, notebookHost, fetchUrl);
  new CellSelection(notebookHost, notebook.cells, nodes, count => {
    const plural = new Intl.PluralRules(language).select(count) === 'one' ? 'one' : 'other';
    showToast(t(`copied.${plural}`, { count }));
  });
  renderToc(notebookHost, tocHost);
  const title = notebookHost.querySelector('.jp-RenderedMarkdown h1');
  if (title) {
    document.title = `${title.textContent!.replace(/¶$/, '')} - nbyomu`;
  }
}

const spec = location.hash.slice(1);
if (spec) {
  document.body.classList.add('nbyomu-mod-viewing');
  load(spec).catch(showError);
}
