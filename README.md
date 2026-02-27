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

## Install from a Release (Recommended)

Download one of the pre-built `.zip` releases from the [Releases page](../../releases) and follow the sideloading tutorial below — no build tools required.

## Build from Source

If you want to modify the extension or build it yourself:

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or later
- npm (included with Node.js)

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

The extension is now ready to sideload. The `lib/axe.min.js` file is created automatically by the build step.

## Sideloading the Extension (Developer Mode)

Chrome does not allow installing extensions outside the Chrome Web Store without enabling Developer Mode. Follow these steps to load the extension manually.

### Option A — Load from source (unpacked folder)

Use this if you cloned the repo and ran the build steps above.

1. Open Chrome and go to **`chrome://extensions`** (type it into the address bar).
2. Turn on the **Developer mode** toggle in the top-right corner of the page.
3. Click the **Load unpacked** button that appears in the top-left toolbar.
4. In the folder picker, navigate to the root of this project (the folder that contains `manifest.json`) and select it.
5. The extension will appear in the list with its name, version, and an **ID**. A small puzzle-piece icon will also appear in the Chrome toolbar.

### Option B — Load from a release `.zip`

Use this if you downloaded a release zip from the Releases page.

1. Download the latest `ada-accessibility-scanner-x.x.x.zip` from the [Releases page](../../releases).
2. Extract the zip to a folder on your computer (e.g. `C:\Extensions\ada-scanner` or `~/extensions/ada-scanner`).
   > **Important:** Chrome needs the extracted folder — do not point it at the `.zip` file itself.
3. Open Chrome and go to **`chrome://extensions`**.
4. Turn on the **Developer mode** toggle in the top-right corner.
5. Click **Load unpacked**.
6. Select the **extracted folder** (the one containing `manifest.json`).
7. The extension will appear and is ready to use.

### Pin the Extension to the Toolbar

After loading, the extension icon may be hidden behind the puzzle-piece menu.

1. Click the **puzzle-piece icon** (Extensions) in the Chrome toolbar.
2. Find **ADA Accessibility Scanner** in the list.
3. Click the **pin icon** next to it so it stays visible in the toolbar.

### Updating the Extension

- **From source:** Pull the latest changes, run `npm install`, then go to `chrome://extensions` and click the **reload ↻** button on the extension card.
- **From a release:** Download and extract the new release over the same folder, then click **reload ↻** on `chrome://extensions`.

### Troubleshooting

| Problem | Solution |
|---------|----------|
| "Load unpacked" button is missing | Make sure **Developer mode** is turned on (toggle in top-right). |
| "Manifest file is missing or unreadable" | You selected the wrong folder. Select the folder that directly contains `manifest.json`. |
| Extension doesn't appear in toolbar | Click the puzzle-piece icon and pin it (see above). |
| Scan does nothing | The extension cannot scan `chrome://` pages, the Chrome Web Store, or other browser-internal pages. Navigate to a regular website first. |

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
