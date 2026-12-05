import '@jupyterlab/theme-light-extension/style/variables.css';
import '@jupyterlab/theme-light-extension/style/theme.css';
import '@jupyterlab/notebook/style/index.css';
import '@jupyterlab/mathjax-extension/style/index.css';
import './style.css';

import type * as nbformat from '@jupyterlab/nbformat';
import { rejoinLines } from './multiline';
import { renderNotebook } from './notebook';
import { CellSelection } from './selection';
import { resolveSource, specFromUrl } from './source';
import { renderToc } from './toc';

const notebookHost = document.getElementById('notebook')!;
const tocHost = document.getElementById('toc')!;
const sourceLink = document.getElementById('source-link') as HTMLAnchorElement;
const message = document.getElementById('message')!;
const toast = document.getElementById('toast')!;
const form = document.getElementById('open-form') as HTMLFormElement;
const input = document.getElementById('open-input') as HTMLInputElement;

form.addEventListener('submit', event => {
  event.preventDefault();
  location.hash = specFromUrl(input.value);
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
  sourceLink.textContent = pageUrl.href;
  message.textContent = 'Loading…';
  // Errors name pageUrl: fetchUrl may carry the API key.
  const response = await fetch(fetchUrl).catch((error: unknown) => {
    // The browser hides why a request failed; CORS is the usual cause here.
    throw new Error(
      `Failed to fetch ${pageUrl.href}. The server may not allow cross-origin reads.`,
      { cause: error }
    );
  });
  if (!response.ok) {
    throw new Error(
      `Failed to fetch ${pageUrl.href}: ${response.status} ${response.statusText}\n` +
        (await response.text())
    );
  }
  const notebook = (await response.json()) as nbformat.INotebookContent;
  rejoinLines(notebook);
  message.textContent = '';
  const nodes = await renderNotebook(notebook, notebookHost, fetchUrl);
  new CellSelection(notebookHost, notebook.cells, nodes, count => {
    toast.textContent = `Copied ${count} ${count === 1 ? 'cell' : 'cells'}`;
    toast.classList.add('nbyomu-mod-visible');
    setTimeout(() => toast.classList.remove('nbyomu-mod-visible'), 1500);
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
  load(spec).catch((error: unknown) => {
    message.textContent = String(error);
    throw error;
  });
}
