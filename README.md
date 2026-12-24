# Music City Glove Works

Static site (no build step) for Nate Johnson's glove shop, served by GitHub Pages.

- `config.js`: phone, services, prices and videos.
- `google-sheet/`: script and setup steps for saving requests to a Google Sheet.
- `google-admin/`: password-checked API behind `admin.html` (orders and before/after video upload).
- `pricing-worksheet.csv`: blank price sheet for Nate to fill in.
- `assets/videos/`: put video files here, then set `file` in `config.js`.

Before launch: fill in prices, confirm the service descriptions, and remove the `noindex` tag in `index.html`.
