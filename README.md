# ADA Accessibility Scanner

A Chrome extension that runs comprehensive ADA/WCAG 2.1 AA accessibility scans on any webpage. Get an accessibility score, letter grade, detailed violation reports, on-page highlighting, and actionable fix recommendations — all powered by [axe-core](https://github.com/dequelabs/axe-core).

## Features

- **Full WCAG 2.1 AA Scan** — Industry-standard accessibility analysis powered by axe-core
- **Accessibility Score & Grade** — Numeric score (0–100) with letter grade (A–F) displayed in an animated progress ring
- **Violation Details** — Every issue listed with severity, description, WCAG criteria, affected elements, and "Learn more" links
- **Actionable Fix Recommendations** — Step-by-step guidance on how to resolve each violation
- **Severity Filtering** — Filter results by Critical, Serious, Moderate, or Minor
- **On-Page Highlighting** — Toggle color-coded outlines, badges, and tooltips directly on the scanned page to locate issues visually
- **Impact Distribution Bar** — Horizontal severity breakdown showing the ratio of critical, serious, moderate, and minor violations
- **Export Reports** — Download a plain-text accessibility report with all findings

## Installation

No coding experience required — just download, extract, and load into Chrome.

### Step 1 — Download the extension

1. Go to the Releases page/sidebar menu on GitHub.
2. Find the latest release at the top of the list.
3. Under **Assets**, click the file named **`ada-accessibility-scanner-x.x.x.zip`** to download it (the numbers are the version, e.g. `1.0.0`).

### Step 2 — Extract to a permanent folder

The extension files need to live in a folder on your computer. Chrome reads from this folder every time you open the browser, so **do not delete or move it after loading**.

**Windows:**

1. Create a folder where the extension will live, for example:
   `C:\Users\YourName\ChromeExtensions\ada-scanner`
2. Right-click the downloaded `.zip` file and choose **Extract All…**
3. Set the destination to the folder you just created.
4. Click **Extract**.
5. Open the folder and make sure you can see files like `manifest.json` directly inside it (not inside an extra sub-folder).

**Mac / Linux:**

1. Create a folder, for example:
   `~/ChromeExtensions/ada-scanner`
2. Double-click the `.zip` to extract it (or run `unzip` in a terminal).
3. Move the extracted files into the folder you created.
4. Make sure `manifest.json` is directly inside that folder.

> **Tip:** Pick a location you won't accidentally delete, like a `ChromeExtensions` folder in your home directory. If you delete or move the folder later, Chrome will disable the extension until you re-load it.

### Step 3 — Load the extension into Chrome

1. Open Google Chrome.
2. Type **`chrome://extensions`** into the address bar and press Enter.
3. In the top-right corner of the page, flip the **Developer mode** toggle to **ON**.
   A few new buttons will appear at the top of the page.
4. Click the **Load unpacked** button (top-left).
5. A folder picker will open. Navigate to the folder where you extracted the files (the one that contains `manifest.json`) and select it.
6. The extension will appear in the list — you should see **"ADA Accessibility Scanner"** with its version number.

### Step 4 — Pin the extension to your toolbar

The extension icon might be hidden by default. To keep it visible:

1. Click the **puzzle-piece icon** (🧩) in the Chrome toolbar (top-right area, near your profile picture).
2. Find **ADA Accessibility Scanner** in the dropdown list.
3. Click the **pin icon** (📌) next to it.
4. The extension icon will now always be visible in your toolbar.

You're all set! Jump to the [Usage](#usage) section to start scanning pages.

### Updating to a New Version

1. Download the new `.zip` from the [Releases page](../../releases).
2. Extract it into the **same folder** you used before, replacing the old files.
3. Go to **`chrome://extensions`** and click the **reload ↻** button on the ADA Accessibility Scanner card.

### Troubleshooting

| Problem | Solution |
|---------|----------|
| "Load unpacked" button is missing | Make sure **Developer mode** is turned on (toggle in top-right corner of `chrome://extensions`). |
| "Manifest file is missing or unreadable" | You selected the wrong folder. Make sure you pick the folder that directly contains `manifest.json` — not the `.zip` file, and not a parent folder. |
| Extension disappears after restarting Chrome | The folder you extracted to was deleted or moved. Extract again to a permanent location and re-load. |
| Extension doesn't appear in the toolbar | Click the puzzle-piece icon and pin it (see Step 4 above). |
| Scan button does nothing or shows an error | The extension cannot scan browser-internal pages like `chrome://`, `chrome://extensions`, or the Chrome Web Store. Navigate to a regular website first. |

---

## Build from Source (Developers)

If you want to modify the code or contribute:

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or later

### Steps

```bash
# 1. Clone the repository
git clone <repo-url>
cd ADA_Chrome_extension

# 2. Install dependencies (also copies axe-core to lib/)
npm install

# 3. Generate extension icons
node scripts/generate-icons.js
```

Then follow **Step 3** above to load the project folder as an unpacked extension.

To reload after making changes, go to `chrome://extensions` and click the **reload ↻** button on the extension card.

## Usage

1. Navigate to any webpage you want to scan.
2. Click the **ADA Accessibility Scanner** icon in the toolbar.
3. Click **Run Accessibility Scan** — the scan may take a few seconds on complex pages (30-second timeout).
4. Review the results:
   - **Score card** — Overall score with animated progress ring and letter grade.
   - **Stats** — Violations, passed rules, and items needing manual review.
   - **Impact bar** — Color-coded severity breakdown at a glance.
   - **Violations list** — Click any violation to expand and see the full description, WCAG tags, fix steps, and affected elements.
5. Use the **filter tabs** (All / Critical / Serious / Moderate / Minor) to narrow results by severity.
6. Click **Show on Page** to overlay color-coded badges and outlines directly on the webpage so you can see exactly where each issue is.
7. Click **Export Report** to download a plain-text report of all findings.
8. Click **Re-scan Page** after making fixes to check your progress.

## How It Works

1. When you click "Run Accessibility Scan", the background service worker injects the axe-core library into the active tab.
2. The content script (`scanner.js`) runs axe-core against the page's DOM, checking WCAG 2.1 Level A, AA, and best-practice rules.
3. Results are sent back to the popup where they are scored and rendered.
4. The scoring algorithm weighs violations by severity and the number of affected elements (capped at 10 per violation).

### On-Page Highlighting

When you click **Show on Page**, the extension injects `highlighter.js` and `highlighter.css` into the page. Each violated element receives:

- A **colored outline** (3 px) matching its severity (red / orange / yellow / blue).
- A small **badge** ("!") in the top-right corner — hover or focus to see a tooltip with the violation title and fix suggestion.
- A **floating summary panel** in the bottom-right corner showing issue counts by severity.

All injected elements use an `ada-scanner-` CSS prefix and maximum z-index values to avoid conflicts with page styles. Click **Hide on Page** to remove everything.

## Scoring System

| Grade | Score Range | Description |
|-------|------------|-------------|
| **A** | 90–100 | Excellent accessibility |
| **B** | 80–89 | Good — minor issues only |
| **C** | 70–79 | Fair — several issues need attention |
| **D** | 60–69 | Poor — many issues present |
| **F** | 0–59  | Critical accessibility problems |

**Score formula:**

- **60 %** — Rule pass rate (`passed rules ÷ total rules`)
- **40 %** — Severity-weighted penalty (impact weights: Critical = 10, Serious = 7, Moderate = 4, Minor = 1)

`Score = (passRate × 60) + ((1 − severityPenalty) × 40)`, clamped to 0–100.

## WCAG Coverage

The scanner evaluates pages against:

- **WCAG 2.0 Level A** — Fundamental accessibility requirements
- **WCAG 2.0 Level AA** — Standard compliance level (most common legal requirement)
- **WCAG 2.1 Level A & AA** — Updated guidelines including mobile accessibility
- **Best Practices** — Additional recommendations beyond WCAG

## Project Structure

```
├── manifest.json              # Chrome Extension Manifest V3
├── package.json               # NPM config & dependencies
├── background/
│   └── background.js          # Service worker — coordinates scanning
├── content/
│   ├── scanner.js             # Content script — runs axe-core in page context
│   ├── highlighter.js         # On-page violation badges, outlines, tooltips
│   └── highlighter.css        # Styles for on-page highlighting
├── popup/
│   ├── popup.html             # Extension popup UI
│   ├── popup.css              # Popup styles
│   └── popup.js               # Popup logic — scoring, rendering, filtering
├── lib/
│   └── axe.min.js             # axe-core library (copied during build)
├── icons/                     # Generated PNG icons (16 / 48 / 128 px)
├── scripts/
│   ├── build.js               # Copies axe-core to lib/
│   └── generate-icons.js      # Generates extension icons from code
└── .github/
    └── workflows/
        └── release.yml        # CI — builds & publishes versioned releases
```

## Permissions

| Permission | Purpose |
|------------|---------|
| `activeTab` | Access the currently active tab so the scanner can read the page |
| `scripting` | Inject axe-core and the highlighter scripts into the page |

No other permissions are requested. The extension cannot read browsing history, access other tabs, or make network requests.

## Technologies

- **[axe-core](https://github.com/dequelabs/axe-core)** — Accessibility testing engine by Deque Systems
- **Chrome Extension Manifest V3** — Latest Chrome extension platform
- **GitHub Actions** — Automated versioned releases

## License

This project is private.
- **Vanilla JavaScript** — No framework dependencies

## Limitations

- Cannot scan `chrome://` pages, extension pages, or `about:` pages
- Some issues require manual review (these appear as "Needs Review")
- The score is an automated estimate — manual accessibility testing is still recommended
- Dynamic content loaded after the initial scan may not be captured

## License

MIT
