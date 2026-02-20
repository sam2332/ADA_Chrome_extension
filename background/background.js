/**
 * ADA Accessibility Scanner - Background Service Worker
 * Coordinates between the popup and content scripts.
 * Injects axe-core and the scanner into the target page.
 */

// Store pending scan callbacks by tab ID
const pendingScans = new Map();

// Handle messages from popup and content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'runScan') {
    handleScan(message.tabId, sendResponse);
    return true; // Keep the message channel open for async response
  }

  if (message.action === 'scanComplete' && sender.tab) {
    const callback = pendingScans.get(sender.tab.id);
    if (callback) {
      callback({ results: message.results });
      pendingScans.delete(sender.tab.id);
    }
  }

  if (message.action === 'scanError' && sender.tab) {
    const callback = pendingScans.get(sender.tab.id);
    if (callback) {
      callback({ error: message.error });
      pendingScans.delete(sender.tab.id);
    }
  }
});

async function handleScan(tabId, sendResponse) {
  try {
    // Set up timeout (30 seconds max)
    const timeout = setTimeout(() => {
      const callback = pendingScans.get(tabId);
      if (callback) {
        callback({ error: 'Scan timed out after 30 seconds. The page may be too complex or unresponsive.' });
        pendingScans.delete(tabId);
      }
    }, 30000);

    // Store the callback
    pendingScans.set(tabId, (result) => {
      clearTimeout(timeout);
      sendResponse(result);
    });

    // First inject axe-core library
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['lib/axe.min.js']
    });

    // Then inject our scanner script
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content/scanner.js']
    });

  } catch (err) {
    pendingScans.delete(tabId);
    sendResponse({
      error: `Failed to inject scanner: ${err.message}. Make sure you're on a regular webpage.`
    });
  }
}
