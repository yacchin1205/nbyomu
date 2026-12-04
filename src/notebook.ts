import { Sanitizer } from '@jupyterlab/apputils';
import { AttachmentsModel, AttachmentsResolver } from '@jupyterlab/attachments';
import { CodeEditor } from '@jupyterlab/codeeditor';
import {
  CodeMirrorEditor,
  CodeMirrorMimeTypeService,
  EditorExtensionRegistry,
  EditorLanguageRegistry,
  EditorThemeRegistry
} from '@jupyterlab/codemirror';
import { createMarkdownParser } from '@jupyterlab/markedparser-extension';
import { MathJaxTypesetter } from '@jupyterlab/mathjax-extension';
import type * as nbformat from '@jupyterlab/nbformat';
import { OutputArea, OutputAreaModel } from '@jupyterlab/outputarea';
import {
  type IRenderMime,
  RenderMimeRegistry,
  standardRendererFactories
} from '@jupyterlab/rendermime';
import { Widget } from '@lumino/widgets';

const languages = new EditorLanguageRegistry();
for (const language of EditorLanguageRegistry.getDefaultLanguages()) {
  languages.addLanguage(language);
}
const themes = new EditorThemeRegistry();
for (const theme of EditorThemeRegistry.getDefaultThemes()) {
  themes.addTheme(theme);
}
const extensions = new EditorExtensionRegistry();
for (const extension of EditorExtensionRegistry.getDefaultExtensions({ themes })) {
  extensions.addExtension(extension);
}
const mimeTypes = new CodeMirrorMimeTypeService(languages);

/**
 * Resolves URLs in the notebook relative to the URL it was fetched from.
 */
class BaseUrlResolver implements IRenderMime.IResolver {
  constructor(private readonly baseUrl: URL) {}

  async resolveUrl(url: string): Promise<string> {
    return new URL(url, this.baseUrl).href;
  }

  async getDownloadUrl(url: string): Promise<string> {
    return url;
  }
}

export function joinSource(source: nbformat.MultilineString): string {
  return typeof source === 'string' ? source : source.join('');
}

/**
 * Render a notebook into `host` as untrusted content, the way JupyterLab
 * renders a notebook it has not trusted.
 */
export async function renderNotebook(
  notebook: nbformat.INotebookContent,
  host: HTMLElement,
  baseUrl: URL
): Promise<void> {
  if (notebook.nbformat !== 4) {
    throw new Error(`Unsupported nbformat: ${notebook.nbformat}`);
  }
  const resolver = new BaseUrlResolver(baseUrl);
  const rendermime = new RenderMimeRegistry({
    initialFactories: standardRendererFactories,
    sanitizer: new Sanitizer(),
    latexTypesetter: new MathJaxTypesetter(),
    markdownParser: createMarkdownParser(languages),
    resolver
  });
  const codeMimeType = notebook.metadata.language_info
    ? mimeTypes.getMimeTypeByLanguage(notebook.metadata.language_info)
    : 'text/plain';

  for (const cell of notebook.cells) {
    const source = joinSource(cell.source);
    switch (cell.cell_type) {
      case 'markdown':
        await renderMarkdownCell(
          host,
          source,
          cell as nbformat.IMarkdownCell,
          rendermime,
          resolver
        );
        break;
      case 'code':
        renderCodeCell(host, source, cell as nbformat.ICodeCell, codeMimeType, rendermime);
        break;
      case 'raw':
        renderRawCell(host, source);
        break;
      default:
        throw new Error(`Unknown cell type: ${cell.cell_type}`);
    }
  }
}

/**
 * Append the frame of a cell to `host`; Lumino widgets can only be attached
 * to nodes already in the document. The frame copies the DOM and classes of
 * JupyterLab's cell widgets, which its stylesheets expect.
 */
function createCell(
  host: HTMLElement,
  type: string,
  source: string
): {
  node: HTMLElement;
  inputArea: HTMLElement;
  prompt: HTMLElement;
} {
  const node = document.createElement('div');
  node.className = `lm-Widget jp-Cell ${type} jp-Notebook-cell`;
  const inputWrapper = document.createElement('div');
  inputWrapper.className = 'lm-Widget lm-Panel jp-Cell-inputWrapper';
  const inputArea = document.createElement('div');
  inputArea.className = 'lm-Widget jp-InputArea jp-Cell-inputArea';
  const prompt = document.createElement('div');
  prompt.className = 'lm-Widget jp-InputPrompt jp-InputArea-prompt';
  inputArea.appendChild(prompt);
  inputWrapper.append(
    createCollapser('jp-InputCollapser jp-Cell-inputCollapser'),
    inputArea,
    createCopyButton(source)
  );
  node.appendChild(inputWrapper);
  host.appendChild(node);
  return { node, inputArea, prompt };
}

function createCollapser(type: string): HTMLElement {
  const collapser = document.createElement('div');
  collapser.className = `lm-Widget jp-Collapser ${type}`;
  const child = document.createElement('div');
  child.className = 'jp-Collapser-child';
  collapser.appendChild(child);
  return collapser;
}

function createCopyButton(source: string): HTMLElement {
  const button = document.createElement('button');
  button.className = 'nbyomu-CopyButton';
  button.type = 'button';
  button.textContent = 'Copy';
  button.title = 'Copy cell source';
  button.addEventListener('click', async () => {
    await navigator.clipboard.writeText(source);
    button.textContent = 'Copied';
    setTimeout(() => {
      button.textContent = 'Copy';
    }, 1500);
  });
  return button;
}

// Defaults of JupyterLab's notebook settings (codeCellConfig, rawCellConfig).
const CODE_CELL_CONFIG = { lineNumbers: false, lineWrap: false };
const RAW_CELL_CONFIG = { lineNumbers: false, matchBrackets: false };

function createEditor(
  source: string,
  mimeType: string,
  config: Record<string, unknown>
): HTMLElement {
  const host = document.createElement('div');
  host.className = 'lm-Widget jp-InputArea-editor';
  host.dataset.type = 'inline';
  const model = new CodeEditor.Model({ mimeType });
  model.sharedModel.setSource(source);
  new CodeMirrorEditor({
    host,
    model,
    extensionsRegistry: extensions,
    languages,
    config: { ...config, readOnly: true }
  });
  host.classList.add('jp-mod-readOnly');
  return host;
}

async function renderMarkdownCell(
  host: HTMLElement,
  source: string,
  cell: nbformat.IMarkdownCell,
  rendermime: RenderMimeRegistry,
  resolver: IRenderMime.IResolver
): Promise<void> {
  const { inputArea } = createCell(host, 'jp-MarkdownCell jp-mod-rendered', source);
  const attachments = new AttachmentsModel({ values: cell.attachments });
  const cellRendermime = rendermime.clone({
    resolver: new AttachmentsResolver({
      parent: resolver,
      model: attachments
    })
  });
  const renderer = cellRendermime.createRenderer('text/markdown');
  renderer.addClass('jp-MarkdownOutput');
  await renderer.renderModel(
    cellRendermime.createModel({ data: { 'text/markdown': source }, trusted: false })
  );
  Widget.attach(renderer, inputArea);
}

function renderCodeCell(
  host: HTMLElement,
  source: string,
  cell: nbformat.ICodeCell,
  mimeType: string,
  rendermime: RenderMimeRegistry
): void {
  const { node, inputArea, prompt } = createCell(host, 'jp-CodeCell', source);
  prompt.textContent = `[${cell.execution_count ?? ' '}]:`;
  inputArea.appendChild(createEditor(source, mimeType, CODE_CELL_CONFIG));
  if (cell.outputs.length === 0) {
    node.classList.add('jp-mod-noOutputs');
    return;
  }
  const outputWrapper = document.createElement('div');
  outputWrapper.className = 'lm-Widget lm-Panel jp-Cell-outputWrapper';
  outputWrapper.appendChild(createCollapser('jp-OutputCollapser jp-Cell-outputCollapser'));
  node.appendChild(outputWrapper);
  const outputArea = new OutputArea({
    model: new OutputAreaModel({ values: cell.outputs, trusted: false }),
    rendermime
  });
  outputArea.addClass('jp-Cell-outputArea');
  Widget.attach(outputArea, outputWrapper);
}

function renderRawCell(host: HTMLElement, source: string): void {
  const { inputArea } = createCell(host, 'jp-RawCell', source);
  inputArea.appendChild(createEditor(source, 'text/plain', RAW_CELL_CONFIG));
}
