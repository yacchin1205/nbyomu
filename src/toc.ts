/**
 * Build the table of contents from the headings of rendered markdown cells,
 * as JupyterLab's table of contents does by default.
 */
export function renderToc(notebook: HTMLElement, toc: HTMLElement): void {
  const headings = notebook.querySelectorAll<HTMLHeadingElement>(
    '.jp-MarkdownCell .jp-RenderedMarkdown :is(h1, h2, h3, h4, h5, h6)'
  );
  const list = document.createElement('ul');
  for (const heading of headings) {
    const label = heading.cloneNode(true) as HTMLElement;
    label.querySelector('.jp-InternalAnchorLink')?.remove();
    const item = document.createElement('li');
    item.dataset.level = heading.tagName.slice(1);
    // A button, not a link: the location hash holds the notebook source.
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label.textContent;
    button.addEventListener('click', () => heading.scrollIntoView());
    item.appendChild(button);
    list.appendChild(item);
  }
  toc.replaceChildren(list);
}
