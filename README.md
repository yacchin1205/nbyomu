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

Notebooks are rendered as untrusted, as JupyterLab renders a notebook it has not trusted: HTML is sanitized and JavaScript outputs do not run.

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
