/**
 * ADA Accessibility Scanner - Popup Script
 * Manages the UI, triggers scans via the background service worker,
 * and renders results with scoring and fix recommendations.
 */

document.addEventListener('DOMContentLoaded', () => {
  // DOM references
  const preScan = document.getElementById('pre-scan');
  const loading = document.getElementById('loading');
  const errorPanel = document.getElementById('error');
  const results = document.getElementById('results');
  const scanBtn = document.getElementById('scan-btn');
  const retryBtn = document.getElementById('retry-btn');
  const rescanBtn = document.getElementById('rescan-btn');
  const exportBtn = document.getElementById('export-btn');
  const highlightBtn = document.getElementById('highlight-btn');
  const errorMessage = document.getElementById('error-message');

  let lastResults = null;
  let highlightsActive = false;

  // ===== State Management =====
  function showPanel(panel) {
    [preScan, loading, errorPanel, results].forEach(p => p.classList.add('hidden'));
    panel.classList.remove('hidden');
  }

  // ===== Event Listeners =====
  scanBtn.addEventListener('click', runScan);
  retryBtn.addEventListener('click', runScan);
  rescanBtn.addEventListener('click', runScan);
  exportBtn.addEventListener('click', exportReport);
  highlightBtn.addEventListener('click', toggleHighlights);

  // Filter tabs
  document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      filterViolations(tab.dataset.filter);
    });
  });

  // ===== Run Scan =====
  async function runScan() {
    showPanel(loading);
    highlightsActive = false;
    highlightBtn.classList.remove('active');
    highlightBtn.innerHTML = highlightBtn.innerHTML.replace('Hide on Page', 'Show on Page');

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (!tab) {
        throw new Error('No active tab found.');
      }

      // Check if we can access the tab
      if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://') || tab.url.startsWith('about:')) {
        throw new Error('Cannot scan browser internal pages. Please navigate to a website.');
      }

      // Send scan request to background service worker
      const response = await chrome.runtime.sendMessage({ action: 'runScan', tabId: tab.id });

      if (response.error) {
        throw new Error(response.error);
      }

      lastResults = response.results;
      renderResults(response.results);
      showPanel(results);

    } catch (err) {
      errorMessage.textContent = err.message || 'An unexpected error occurred during the scan.';
      showPanel(errorPanel);
    }
  }

  // ===== Scoring System =====
  function calculateScore(axeResults) {
    const violations = axeResults.violations || [];
    const passes = axeResults.passes || [];
    const incomplete = axeResults.incomplete || [];

    const totalRules = violations.length + passes.length + incomplete.length;
    if (totalRules === 0) return { score: 100, grade: 'A' };

    // Weight violations by impact severity and number of affected elements
    let deductions = 0;
    let maxPossibleDeductions = 0;

    violations.forEach(v => {
      const elementCount = v.nodes ? v.nodes.length : 1;
      const weight = getImpactWeight(v.impact);
      deductions += weight * Math.min(elementCount, 10); // Cap element influence
      maxPossibleDeductions += weight * 10;
    });

    // Base score from rule pass rate
    const rulePassRate = passes.length / totalRules;

    // Severity-weighted score
    const severityPenalty = maxPossibleDeductions > 0
      ? Math.min(deductions / Math.max(maxPossibleDeductions, 1), 1)
      : 0;

    // Combined score: 60% rule pass rate + 40% severity-adjusted
    const rawScore = (rulePassRate * 60) + ((1 - severityPenalty) * 40);
    const score = Math.round(Math.max(0, Math.min(100, rawScore)));

    return {
      score,
      grade: scoreToGrade(score)
    };
  }

  function getImpactWeight(impact) {
    switch (impact) {
      case 'critical': return 10;
      case 'serious': return 7;
      case 'moderate': return 4;
      case 'minor': return 1;
      default: return 3;
    }
  }

  function scoreToGrade(score) {
    if (score >= 90) return 'A';
    if (score >= 80) return 'B';
    if (score >= 70) return 'C';
    if (score >= 60) return 'D';
    return 'F';
  }

  function getGradeSummary(grade, violationCount) {
    if (violationCount === 0) return 'Excellent! No accessibility violations detected.';
    const summaries = {
      'A': 'Great accessibility with only minor issues to address.',
      'B': 'Good accessibility. A few issues should be fixed.',
      'C': 'Fair accessibility. Several issues need attention.',
      'D': 'Poor accessibility. Many issues require immediate fixes.',
      'F': 'Critical accessibility problems. Urgent action needed.'
    };
    return summaries[grade] || '';
  }

  // ===== Render Results =====
  function renderResults(axeResults) {
    const { score, grade } = calculateScore(axeResults);
    const violations = axeResults.violations || [];
    const passes = axeResults.passes || [];
    const incomplete = axeResults.incomplete || [];

    // --- Score ring ---
    const scoreGrade = document.getElementById('score-grade');
    const scoreNumber = document.getElementById('score-number');
    const scoreSummary = document.getElementById('score-summary');
    const scoreRingFill = document.getElementById('score-ring-fill');
    const scoreRing = document.getElementById('score-ring');

    scoreGrade.textContent = grade;
    scoreNumber.textContent = `${score}/100`;
    scoreSummary.textContent = getGradeSummary(grade, violations.length);

    // Animate ring
    const circumference = 2 * Math.PI * 52; // r=52
    const offset = circumference - (score / 100) * circumference;
    setTimeout(() => {
      scoreRingFill.style.strokeDashoffset = offset;
    }, 50);

    // Color class
    const card = document.querySelector('.score-card');
    card.className = 'score-card score-' + grade.toLowerCase();

    // --- Stats ---
    document.getElementById('stat-violations').textContent = violations.length;
    document.getElementById('stat-passes').textContent = passes.length;
    document.getElementById('stat-incomplete').textContent = incomplete.length;

    // --- Impact bar ---
    const impactCounts = { critical: 0, serious: 0, moderate: 0, minor: 0 };
    violations.forEach(v => {
      const impact = v.impact || 'moderate';
      impactCounts[impact] = (impactCounts[impact] || 0) + 1;
    });

    const totalViolations = violations.length || 1;
    document.getElementById('bar-critical').style.width = `${(impactCounts.critical / totalViolations) * 100}%`;
    document.getElementById('bar-serious').style.width = `${(impactCounts.serious / totalViolations) * 100}%`;
    document.getElementById('bar-moderate').style.width = `${(impactCounts.moderate / totalViolations) * 100}%`;
    document.getElementById('bar-minor').style.width = `${(impactCounts.minor / totalViolations) * 100}%`;

    // --- Violations list ---
    renderViolationsList(violations);

    // Reset filter
    document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
    document.querySelector('[data-filter="all"]').classList.add('active');
  }

  function renderViolationsList(violations) {
    const list = document.getElementById('violations-list');
    const noViolations = document.getElementById('no-violations');

    list.innerHTML = '';

    if (violations.length === 0) {
      list.classList.add('hidden');
      noViolations.classList.remove('hidden');
      return;
    }

    list.classList.remove('hidden');
    noViolations.classList.add('hidden');

    // Sort by impact severity
    const impactOrder = { critical: 0, serious: 1, moderate: 2, minor: 3 };
    const sorted = [...violations].sort((a, b) =>
      (impactOrder[a.impact] ?? 2) - (impactOrder[b.impact] ?? 2)
    );

    sorted.forEach(violation => {
      const card = createViolationCard(violation);
      list.appendChild(card);
    });
  }

  function createViolationCard(violation) {
    const card = document.createElement('div');
    card.className = 'violation-card';
    card.dataset.impact = violation.impact || 'moderate';

    const elementCount = violation.nodes ? violation.nodes.length : 0;

    // WCAG tags
    const tags = (violation.tags || [])
      .filter(t => t.startsWith('wcag') || t.startsWith('best-practice'))
      .slice(0, 5)
      .map(t => `<span class="wcag-tag">${escapeHtml(t)}</span>`)
      .join('');

    // Fix suggestions from nodes
    const fixes = [];
    if (violation.nodes && violation.nodes.length > 0) {
      violation.nodes.forEach(node => {
        if (node.failureSummary) {
          const fixLines = node.failureSummary
            .split('\n')
            .filter(line => line.trim())
            .map(line => line.replace(/^Fix (any|all) of the following:\s*/i, '').trim())
            .filter(line => line.length > 0);
          fixLines.forEach(f => {
            if (!fixes.includes(f)) fixes.push(f);
          });
        }
      });
    }

    const fixHtml = fixes.length > 0
      ? `<div class="fix-section">
           <div class="fix-label">How to Fix</div>
           <div class="fix-text">${fixes.map(f => '• ' + escapeHtml(f)).join('<br>')}</div>
         </div>`
      : '';

    // Affected elements (show up to 5)
    const elements = (violation.nodes || []).slice(0, 5);
    const elementsHtml = elements.length > 0
      ? `<div class="element-list">
           <div class="element-list-title">Affected Elements (${elementCount})</div>
           ${elements.map(n => `<div class="element-item">${escapeHtml(n.html || n.target?.join(', ') || 'Unknown element')}</div>`).join('')}
           ${elementCount > 5 ? `<div class="element-item" style="color:#94a3b8;font-style:italic;">... and ${elementCount - 5} more</div>` : ''}
         </div>`
      : '';

    card.innerHTML = `
      <div class="violation-header">
        <span class="impact-badge ${violation.impact || 'moderate'}">${violation.impact || 'moderate'}</span>
        <span class="violation-title">${escapeHtml(violation.help || violation.description || 'Unknown issue')}</span>
        <span class="violation-count">${elementCount} elem${elementCount !== 1 ? 's' : ''}</span>
        <svg class="violation-chevron" viewBox="0 0 16 16" fill="none">
          <path d="M6 4L10 8L6 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>
      <div class="violation-body">
        <div class="violation-description">${escapeHtml(violation.description || '')}</div>
        <div class="wcag-tags">${tags}</div>
        ${fixHtml}
        ${elementsHtml}
        ${violation.helpUrl ? `<a href="${escapeHtml(violation.helpUrl)}" target="_blank" rel="noopener" style="font-size:11px;color:#6366f1;text-decoration:none;font-weight:500;">Learn more →</a>` : ''}
      </div>
    `;

    // Toggle expand
    card.querySelector('.violation-header').addEventListener('click', () => {
      card.classList.toggle('expanded');
    });

    return card;
  }

  // ===== Filter =====
  function filterViolations(filter) {
    const cards = document.querySelectorAll('.violation-card');
    const noViolations = document.getElementById('no-violations');
    let visibleCount = 0;

    cards.forEach(card => {
      if (filter === 'all' || card.dataset.impact === filter) {
        card.classList.remove('hidden');
        visibleCount++;
      } else {
        card.classList.add('hidden');
      }
    });

    if (visibleCount === 0) {
      noViolations.classList.remove('hidden');
    } else {
      noViolations.classList.add('hidden');
    }
  }

  // ===== Highlight on Page =====
  async function toggleHighlights() {
    if (!lastResults) return;

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab) return;

      if (highlightsActive) {
        await chrome.tabs.sendMessage(tab.id, { action: 'clearHighlights' });
        highlightsActive = false;
        highlightBtn.classList.remove('active');
        highlightBtn.innerHTML = highlightBtn.innerHTML.replace('Hide on Page', 'Show on Page');
      } else {
        // Inject highlighter CSS and JS directly from popup
        await chrome.scripting.insertCSS({
          target: { tabId: tab.id },
          files: ['content/highlighter.css']
        });
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['content/highlighter.js']
        });

        // Send violations to the content script
        await chrome.tabs.sendMessage(tab.id, {
          action: 'highlightViolations',
          violations: lastResults.violations || []
        });

        highlightsActive = true;
        highlightBtn.classList.add('active');
        highlightBtn.innerHTML = highlightBtn.innerHTML.replace('Show on Page', 'Hide on Page');
      }
    } catch (err) {
      console.error('Highlight toggle failed:', err);
    }
  }

  // ===== Export =====
  function exportReport() {
    if (!lastResults) return;

    const { score, grade } = calculateScore(lastResults);
    const violations = lastResults.violations || [];
    const timestamp = new Date().toISOString();

    let report = `ADA Accessibility Scan Report\n`;
    report += `${'='.repeat(50)}\n\n`;
    report += `URL: ${lastResults.url || 'Unknown'}\n`;
    report += `Date: ${new Date(timestamp).toLocaleString()}\n`;
    report += `Score: ${score}/100 (Grade: ${grade})\n\n`;
    report += `Summary\n${'-'.repeat(30)}\n`;
    report += `Violations: ${violations.length}\n`;
    report += `Passed Rules: ${(lastResults.passes || []).length}\n`;
    report += `Needs Review: ${(lastResults.incomplete || []).length}\n\n`;

    if (violations.length > 0) {
      report += `Violations Detail\n${'-'.repeat(30)}\n\n`;

      violations.forEach((v, i) => {
        report += `${i + 1}. [${(v.impact || 'unknown').toUpperCase()}] ${v.help || v.description}\n`;
        report += `   Rule: ${v.id}\n`;
        report += `   Description: ${v.description}\n`;
        if (v.tags) report += `   WCAG: ${v.tags.filter(t => t.startsWith('wcag')).join(', ')}\n`;
        report += `   Affected Elements: ${v.nodes ? v.nodes.length : 0}\n`;

        if (v.nodes && v.nodes.length > 0) {
          v.nodes.slice(0, 3).forEach(n => {
            report += `     - ${n.html || n.target?.join(', ') || 'Unknown'}\n`;
            if (n.failureSummary) {
              report += `       Fix: ${n.failureSummary.replace(/\n/g, '\n            ')}\n`;
            }
          });
          if (v.nodes.length > 3) {
            report += `     ... and ${v.nodes.length - 3} more elements\n`;
          }
        }

        if (v.helpUrl) report += `   Learn more: ${v.helpUrl}\n`;
        report += `\n`;
      });
    }

    report += `\n${'='.repeat(50)}\n`;
    report += `Powered by axe-core | WCAG 2.1 AA\n`;

    // Download as text file
    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ada-scan-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ===== Utilities =====
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
});
