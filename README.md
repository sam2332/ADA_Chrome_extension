# ADA Accessibility Scanner - Chrome Extension

A Chrome extension that runs comprehensive ADA/WCAG 2.1 AA accessibility scans on any webpage and provides an accessibility score, letter grade, and actionable fix recommendations.

## Features

- **Full WCAG 2.1 AA Scan** — Powered by [axe-core](https://github.com/dequelabs/axe-core), the industry-standard accessibility testing engine
- **Accessibility Score** — Numeric score (0–100) with letter grade (A–F)
- **Violation Details** — Every issue listed with severity, description, WCAG criteria, and affected elements
- **Fix Recommendations** — Actionable guidance on how to resolve each violation
- **Severity Filtering** — Filter results by Critical, Serious, Moderate, or Minor
- **Export Reports** — Download a plain-text accessibility report
- **Impact Visualization** — Color-coded severity bar showing issue distribution

## Installation

### From Source (Developer Mode)

1. **Clone/download** this repository

2. **Install dependencies and build:**
   ```bash
   npm install
   ```
   This will install axe-core and copy it to the `lib/` folder automatically.

3. **Generate icons:**
   ```bash
   node scripts/generate-icons.js
   ```

4. **Load in Chrome:**
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable **Developer mode** (toggle in top-right)
   - Click **Load unpacked**
   - Select this project folder

5. **Use it:**
   - Navigate to any webpage
   - Click the ADA Scanner extension icon in the toolbar
   - Click **Run Accessibility Scan**
   - Review results, filter by severity, and export reports

## How It Works

1. When you click "Run Accessibility Scan", the extension injects the axe-core library into the current page
2. axe-core analyzes the page's DOM against WCAG 2.1 Level A and AA success criteria plus best practices
3. Results are sent back to the popup where they're scored and displayed
4. The scoring algorithm weighs violations by their severity (critical → minor) and the number of affected elements

## Scoring System

| Grade | Score Range | Meaning |
|-------|------------|---------|
| A     | 90–100     | Excellent accessibility |
| B     | 80–89      | Good, minor issues |
| C     | 70–79      | Fair, several issues |
| D     | 60–69      | Poor, many issues |
| F     | 0–59       | Critical problems |

The score is calculated using:
- **60%** — Rule pass rate (passed rules / total rules evaluated)
- **40%** — Severity-weighted penalty (violations weighted by impact level and element count)

## Project Structure

```
├── manifest.json              # Chrome Extension Manifest V3
├── package.json               # NPM dependencies (axe-core)
├── background/
│   └── background.js          # Service worker - coordinates scanning
├── content/
│   └── scanner.js             # Content script - runs axe-core in page
├── popup/
│   ├── popup.html             # Extension popup UI
│   ├── popup.css              # Popup styles
│   └── popup.js               # Popup logic, scoring, rendering
├── lib/
│   └── axe.min.js             # axe-core library (copied during build)
├── icons/
│   ├── icon16.png             # Toolbar icon
│   ├── icon48.png             # Extensions page icon
│   └── icon128.png            # Chrome Web Store icon
└── scripts/
    ├── build.js               # Copies axe-core to lib/
    └── generate-icons.js      # Generates extension icons
```

## WCAG Coverage

The scanner checks for:
- **WCAG 2.0 Level A** — Fundamental accessibility requirements
- **WCAG 2.0 Level AA** — Standard compliance level (most common legal requirement)
- **WCAG 2.1 Level A & AA** — Updated guidelines including mobile accessibility
- **Best Practices** — Additional recommendations beyond WCAG

## Technologies

- **axe-core** — Accessibility testing engine by Deque Systems
- **Chrome Extension Manifest V3** — Latest Chrome extension platform
- **Vanilla JavaScript** — No framework dependencies

## Limitations

- Cannot scan `chrome://` pages, extension pages, or `about:` pages
- Some issues require manual review (these appear as "Needs Review")
- The score is an automated estimate — manual accessibility testing is still recommended
- Dynamic content loaded after the initial scan may not be captured

## License

MIT
