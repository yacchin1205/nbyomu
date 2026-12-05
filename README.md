# nbyomu

A viewer for Jupyter notebooks shared by URL. It runs entirely in the browser on GitHub Pages and renders notebooks with JupyterLab's own renderers, so they look as they do in JupyterLab.

https://yacchin1205.github.io/nbyomu/

## Opening a notebook

Paste a URL on the top page, or link to the viewer with the source in the location hash:

| Hash | Source |
|---|---|
| `#gd/<fileId>` | A Google Drive file shared with "Anyone with the link" |
| `#gh/<owner>/<repo>/<ref>/<path>` | A file on GitHub (`raw.githubusercontent.com`) |
| `#url/<url>` | Any URL whose server allows cross-origin reads |

The hash is never sent to a server, so a link to a notebook stays between the people who share it and the host of the notebook.

The interface follows the browser's preferred languages: Japanese or English.

Notebooks are rendered as untrusted, as JupyterLab renders a notebook it has not trusted: HTML is sanitized and JavaScript outputs do not run.

## Copying cells

Select cells as in JupyterLab's command mode: click a cell, Shift+click or Shift+ArrowUp/ArrowDown to extend the selection, ArrowUp/ArrowDown or K/J to move. C or Ctrl/Cmd+C copies the selected cells, outputs included, in JupyterLab's format: a JSON array of cells as text. JupyterLab pastes them as cells with V when "Use system clipboard for copy/cut/paste of cells" (`useSystemClipboardForCells`) is enabled in its notebook settings; elsewhere the JSON is pasted as text. Selected text is copied as text, as usual.

## Google Drive

Drive's download URLs refuse cross-site requests from browsers, so nbyomu reads Drive files through the Drive API, which needs an API key. Create one in a Google Cloud project with:

- API restrictions: Google Drive API only
- Application restrictions: websites, `https://yacchin1205.github.io/*` (browsers send only the origin as the referrer)

and set it as the repository variable `GOOGLE_API_KEY`. The key is embedded in the published page, as browser keys are.

## Development

```sh
npm install
npm run dev
npm test
```

To read Drive files locally, set `VITE_GOOGLE_API_KEY` and allow `http://localhost:5173/*` for the key.
