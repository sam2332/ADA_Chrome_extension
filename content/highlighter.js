/**
 * ADA Accessibility Scanner - In-page Highlighter
 * Injected into the page to visually highlight elements with violations.
 * Receives violation data via chrome.runtime messages.
 */

(function () {
  // Prevent double-injection
  if (window.__adaHighlighterReady) return;
  window.__adaHighlighterReady = true;

  const BADGE_COLORS = {
    critical: '#ef4444',
    serious: '#f97316',
    moderate: '#eab308',
    minor: '#3b82f6'
  };

  // Listen for highlight commands
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.action === 'highlightViolations') {
      clearHighlights();
      applyHighlights(message.violations);
      sendResponse({ success: true });
      return true;
    }
    if (message.action === 'clearHighlights') {
      clearHighlights();
      sendResponse({ success: true });
      return true;
    }
  });

  function applyHighlights(violations) {
    if (!violations || violations.length === 0) return;

    const counts = { critical: 0, serious: 0, moderate: 0, minor: 0 };

    // Map elements to their worst violation for badge display
    const elementMap = new Map();

    violations.forEach(violation => {
      const impact = violation.impact || 'moderate';
      const nodes = violation.nodes || [];

      nodes.forEach(node => {
        const selectors = node.target || [];
        selectors.forEach(selector => {
          // axe target can be a string or array of strings (for shadow DOM)
          const sel = Array.isArray(selector) ? selector[selector.length - 1] : selector;
          let el;
          try {
            el = document.querySelector(sel);
          } catch (_) {
            // Invalid selector, skip
            return;
          }
          if (!el) return;

          const existing = elementMap.get(el);
          const impactRank = { critical: 0, serious: 1, moderate: 2, minor: 3 };
          if (!existing || impactRank[impact] < impactRank[existing.impact]) {
            elementMap.set(el, {
              impact,
              help: violation.help || violation.description || 'Accessibility issue',
              fixSummary: extractFix(node),
              count: (existing ? existing.count : 0) + 1
            });
          } else {
            existing.count++;
          }
        });
      });
    });

    // Apply highlights to each element
    elementMap.forEach((info, el) => {
      counts[info.impact] = (counts[info.impact] || 0) + 1;
      highlightElement(el, info);
    });

    showPanel(counts);
  }

  function extractFix(node) {
    if (!node.failureSummary) return '';
    return node.failureSummary
      .split('\n')
      .filter(l => l.trim())
      .map(l => l.replace(/^Fix (any|all) of the following:\s*/i, '').trim())
      .filter(l => l.length > 0)
      .slice(0, 2)
      .join('; ');
  }

  function highlightElement(el, info) {
    // Mark for cleanup
    el.classList.add('ada-scanner-highlight', 'ada-scanner-' + info.impact);
    el.dataset.adaHighlighted = 'true';

    // Ensure the element can contain positioned children  
    const pos = getComputedStyle(el).position;
    if (pos === 'static') {
      el.style.position = 'relative';
      el.dataset.adaResetPosition = 'true';
    }

    // Badge
    const badge = document.createElement('div');
    badge.className = 'ada-scanner-badge';
    badge.style.setProperty('--ada-badge-color', BADGE_COLORS[info.impact] || BADGE_COLORS.moderate);
    badge.textContent = '!';
    badge.setAttribute('tabindex', '0');
    badge.setAttribute('role', 'button');
    badge.setAttribute('aria-label', 'Accessibility issue: ' + info.help);

    // Tooltip
    const tooltip = document.createElement('div');
    tooltip.className = 'ada-scanner-tooltip';
    tooltip.innerHTML =
      '<span class="ada-scanner-tooltip-impact ada-scanner-' + escapeAttr(info.impact) + '">' + escapeHtml(info.impact) + '</span>' +
      '<div class="ada-scanner-tooltip-title">' + escapeHtml(info.help) + '</div>' +
      (info.fixSummary ? '<div class="ada-scanner-tooltip-fix">' + escapeHtml(info.fixSummary) + '</div>' : '');

    el.appendChild(badge);
    el.appendChild(tooltip);
  }

  function showPanel(counts) {
    const total = counts.critical + counts.serious + counts.moderate + counts.minor;
    if (total === 0) return;

    const panel = document.createElement('div');
    panel.className = 'ada-scanner-panel';
    panel.id = 'ada-scanner-panel';

    let countsHtml = '';
    for (const [level, count] of Object.entries(counts)) {
      if (count > 0) {
        countsHtml += '<span class="ada-scanner-panel-count">' +
          '<span class="ada-scanner-panel-dot ada-scanner-' + level + '"></span>' +
          count + '</span>';
      }
    }

    panel.innerHTML =
      '<span class="ada-scanner-panel-title">ADA Scanner</span>' +
      '<span class="ada-scanner-panel-counts">' + countsHtml + '</span>' +
      '<span style="color:#94a3b8 !important;font-size:12px !important;">' + total + ' issues</span>' +
      '<button class="ada-scanner-panel-close" aria-label="Close highlights">&times;</button>';

    panel.querySelector('.ada-scanner-panel-close').addEventListener('click', clearHighlights);

    document.body.appendChild(panel);
  }

  function clearHighlights() {
    // Remove badges and tooltips
    document.querySelectorAll('.ada-scanner-badge, .ada-scanner-tooltip').forEach(el => el.remove());

    // Remove panel
    const panel = document.getElementById('ada-scanner-panel');
    if (panel) panel.remove();

    // Un-highlight elements
    document.querySelectorAll('[data-ada-highlighted]').forEach(el => {
      el.classList.remove(
        'ada-scanner-highlight',
        'ada-scanner-critical',
        'ada-scanner-serious',
        'ada-scanner-moderate',
        'ada-scanner-minor'
      );
      if (el.dataset.adaResetPosition === 'true') {
        el.style.position = '';
        delete el.dataset.adaResetPosition;
      }
      delete el.dataset.adaHighlighted;
    });
  }

  function escapeHtml(str) {
    const d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
  }

  function escapeAttr(str) {
    return str.replace(/[&"'<>]/g, c => ({
      '&': '&amp;', '"': '&quot;', "'": '&#39;', '<': '&lt;', '>': '&gt;'
    })[c]);
  }
})();
