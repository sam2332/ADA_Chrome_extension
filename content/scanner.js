/**
 * ADA Accessibility Scanner - Content Script
 * Injected into web pages to run axe-core accessibility scans.
 * This script is injected programmatically by the background service worker.
 */

(async function () {
  // Prevent double-injection
  if (window.__adaScannerRunning) {
    return;
  }
  window.__adaScannerRunning = true;

  try {
    // axe-core is injected before this script by the background worker
    if (typeof axe === 'undefined') {
      throw new Error('axe-core library not loaded.');
    }

    // Configure axe for WCAG 2.1 AA scanning
    axe.configure({
      rules: axe.getRules(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).map(rule => ({
        id: rule.ruleId,
        enabled: true
      }))
    });

    // Run the scan
    const results = await axe.run(document, {
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']
      },
      resultTypes: ['violations', 'passes', 'incomplete'],
      elementRef: false // Don't include DOM element references (not serializable)
    });

    // Send results back
    chrome.runtime.sendMessage({
      action: 'scanComplete',
      results: {
        url: window.location.href,
        title: document.title,
        timestamp: new Date().toISOString(),
        violations: results.violations,
        passes: results.passes,
        incomplete: results.incomplete,
        inapplicable: results.inapplicable
      }
    });

  } catch (err) {
    chrome.runtime.sendMessage({
      action: 'scanError',
      error: err.message || 'Unknown error during scan.'
    });
  } finally {
    window.__adaScannerRunning = false;
  }
})();
