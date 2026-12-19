# Studio Raavana - Quotation Website

A single-page quotation tool for Studio Raavana (Jaffna, Sri Lanka). Customers choose their event, crew and album, see the total price instantly, then download a PDF quotation or contact the studio on WhatsApp.

Plain HTML, CSS and JavaScript. No framework, no build step, no server.

## Features

- Events: Wedding, Birthday, Puberty ceremony
- Coverage: Photo + Video or Photo only
- Crew control for the main event day, outdoor shoot, Mehandi / Sangeet and reception (photographers and cinematographers separately)
- Album: size, number of sheets
- Required fields: customer name, mobile number (digits only), event date
- Only the final total is shown on the website and in the PDF (no per-item prices)
- PDF is created in the browser (jsPDF), so it works on any phone or computer
- Tamil customer names are supported in the PDF
- "Contact & Book" opens WhatsApp with the full selection and total
- Installable on a phone home screen (PWA) and loads fast on repeat visits
- Optional: save every quotation request into a Google Sheet

## Files

| File | Purpose |
|---|---|
| `index.html` | Page structure |
| `style.css` | Design |
| `script.js` | Pricing, PDF, WhatsApp, validation |
| `manifest.json` | Home screen app settings |
| `sw.js` | Offline and repeat-visit caching |
| `icon.svg` | App icon |

Keep all six files in the same folder. The main page must be named `index.html`.

## Publish on GitHub Pages

1. Create a new **public** repository.
2. Upload all six files (Add file > Upload files) and commit.
3. Open **Settings > Pages**.
4. Under Branch choose `main` and folder `/ (root)`, then Save.
5. After about a minute the site is live at `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`.

To update the site later, upload the changed files again. If a phone still shows the old version, refresh once.

## Pricing

All prices are at the top of `script.js` in the `R` block.

```js
var R = {
  photo: 15000,      // photographer, event day (per person)
  video: 20000,      // videographer, event day (per person)
  edit: 30000,       // video editing (once, when video is included)
  xPhoto: 10000,     // outdoor photographer, per day
  xVideo: 10000,     // outdoor videographer, per day
  albumBase: { '12x18': 30000, '12x30': 40000, '16x24': 40000 }, // 30 sheets included
  sheetEdit: 350,    // album editing per sheet (for the included sheets)
  includedSheets: 30,
  extraSheet: 2500,  // each sheet above 30, no profit added
  margin: 1.5        // 1.5 = 50% profit
};
```

How the total is calculated:

```
cost  = crew + outdoor + Mehandi + reception + album base + (30 x 350 editing)
total = cost x margin  +  (extra sheets x 2500)
```

Extra sheets are added after the profit, so they are never multiplied by the margin.

Example: Birthday, photo only, 1 photographer, no outdoor, 16x24 album, 30 sheets:
`(15,000 + 40,000 + 10,500) x 1.5 = Rs. 98,250`. With 40 sheets: `98,250 + 10 x 2,500 = Rs. 123,250`.

Note: the prices above are sample values. Replace them with the studio's real prices before going live.

## Terms shown in the PDF

Edit the `TERMS` list in `script.js` to change the wording.

- Client provides food and stay for the crew at outstation events; travel expenses cleared within 7 days
- 40% advance on booking, 50% on the event day (total 90%), final 10% on delivery
- Advance is non-refundable if the client cancels or postpones
- Studio may display curated work on its portfolio and social media

## Contact details

Change the WhatsApp number and phone text at the top of `script.js` (`WA` and `PHONE_TEXT`), and the studio name and address inside the PDF section of the same file.

## Optional: save quotations to Google Sheet

1. Create a Google Sheet, open Extensions > Apps Script and paste:

```js
function doPost(e) {
  var d = JSON.parse(e.postData.contents);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Quotations') || ss.insertSheet('Quotations');
  if (sh.getLastRow() === 0) {
    sh.appendRow(['Time','Action','Name','Mobile','Event','Event date','Coverage','Total']);
  }
  sh.appendRow([new Date(), d.action, d.name, "'" + d.phone, d.eventType, d.eventDate, d.coverage, d.total]);
  return ContentService.createTextOutput('ok');
}
```

2. Deploy > New deployment > Web app > Execute as: Me, Who has access: Anyone.
3. Copy the Web App URL into `var SHEET_URL = '';` at the top of `script.js`.

If `SHEET_URL` is empty, nothing is saved and the site works normally.

## Browser notes

- PDF download can fail inside WhatsApp, Facebook or Instagram in-app browsers. The page shows a notice asking the user to open it in Chrome or Safari.
- The PDF library and fonts load from the internet (cdnjs and Google Fonts), so the first visit needs a connection.
