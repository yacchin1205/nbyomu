const CURRENT_CLASS = 'nbyomu-mod-current';

/**
 * Build the table of contents from the headings of rendered markdown cells,
 * as JupyterLab's table of contents does by default, and keep the heading
 * of the part being read marked in it.
 */
export function renderToc(notebook: HTMLElement, toc: HTMLElement): void {
  const headings = [
    ...notebook.querySelectorAll<HTMLHeadingElement>(
      '.jp-MarkdownCell .jp-RenderedMarkdown :is(h1, h2, h3, h4, h5, h6)'
    )
  ];
  const list = document.createElement('ul');
  const items = headings.map(heading => {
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
    return item;
  });
  toc.replaceChildren(list);
  const scrollMargins = headings.map(heading =>
    parseFloat(getComputedStyle(heading).scrollMarginTop)
  );

  let current: HTMLElement | undefined;
  let scheduled = false;
  const update = () => {
    scheduled = false;
    const next = items[currentHeadingIndex(headings, scrollMargins)];
    if (next === current) {
      return;
    }
    current?.classList.remove(CURRENT_CLASS);
    next?.classList.add(CURRENT_CLASS);
    current = next;
    if (next) {
      keepVisible(toc, next);
    }
  };
  const schedule = () => {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(update);
    }
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  update();
}

/**
 * The index of the last heading scrolled up to where scrolling to it stops
 * (its scroll margin), as clicking it in the table of contents does, or -1
 * before the first. At the end of the page, headings that can never get
 * there count once they are in view.
 */
function currentHeadingIndex(headings: HTMLElement[], scrollMargins: number[]): number {
  const atEnd =
    window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 1;
  let index = -1;
  headings.forEach((heading, i) => {
    const line = atEnd ? window.innerHeight : scrollMargins[i] + 1;
    if (heading.getBoundingClientRect().top <= line) {
      index = i;
    }
  });
  return index;
}

/** Scroll the table of contents, not the page, to show `item`. */
function keepVisible(toc: HTMLElement, item: HTMLElement): void {
  if (item.offsetTop < toc.scrollTop) {
    toc.scrollTop = item.offsetTop;
  } else if (item.offsetTop + item.offsetHeight > toc.scrollTop + toc.clientHeight) {
    toc.scrollTop = item.offsetTop + item.offsetHeight - toc.clientHeight;
  }
}
