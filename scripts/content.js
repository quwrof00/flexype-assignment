chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'SCAN_PAGE') {
    scanPage().then(data => sendResponse(data));
    return true;
  }
});

async function scanPage() {
  const mainWorldData = await injectAndGetData();
  const disabledIntegrations = scanForDisabledIntegrations();
  const domSignals = scanDOMForFlexyPe();

  const DETECTION_THRESHOLD = 5;

  const flexypeScores = {
    checkout: (mainWorldData.flexypeProducts?.checkout || 0) + domSignals.checkout,
    pass: (mainWorldData.flexypeProducts?.pass || 0) + domSignals.pass,
    cart: (mainWorldData.flexypeProducts?.cart || 0) + domSignals.cart
  };

  const result = {
    storeInfo: mainWorldData.storeInfo || {},
    flexypeProducts: {
      checkout: flexypeScores.checkout >= DETECTION_THRESHOLD,
      pass: flexypeScores.pass >= DETECTION_THRESHOLD,
      cart: flexypeScores.cart >= DETECTION_THRESHOLD
    },
    disabledIntegrations: disabledIntegrations,
    thirdPartyApps: mainWorldData.thirdPartyApps || []
  };

  result.storeInfo.currentPage = getCurrentPageType(result.storeInfo);
  result.storeInfo.url = window.location.hostname;

  return result;
}

function injectAndGetData() {
  return new Promise((resolve) => {
    const messageListener = (event) => {
      if (event.source !== window) return;
      if (event.data.type && event.data.type === 'FLEXYPE_INSPECTOR_DATA') {
        window.removeEventListener('message', messageListener);
        resolve(event.data.payload);
      }
    };
    window.addEventListener('message', messageListener);

    const script = document.createElement('script');
    script.src = chrome.runtime.getURL('scripts/inject.js');
    script.onload = function() {
      this.remove();
    };
    (document.head || document.documentElement).appendChild(script);
    
    setTimeout(() => {
      window.removeEventListener('message', messageListener);
      resolve({ storeInfo: {}, flexypeProducts: {}, thirdPartyApps: [] });
    }, 2000);
  });
}

function scanForDisabledIntegrations() {
  const disabled = [];
  
  const iterator = document.createNodeIterator(
    document.documentElement,
    NodeFilter.SHOW_COMMENT,
    null,
    false
  );
  
  let currentNode;
  while ((currentNode = iterator.nextNode())) {
    const commentText = currentNode.nodeValue;
    if (commentText.toLowerCase().includes('flexy')) {
      disabled.push({
        type: 'comment',
        snippet: `<!-- ${commentText.trim()} -->`
      });
    }
  }

  const hiddenElements = document.querySelectorAll('[id*="flexy" i], [class*="flexy" i]');
  hiddenElements.forEach(el => {
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') {
      disabled.push({
        type: 'hidden_element',
        snippet: el.outerHTML
      });
    }
  });

  return disabled;
}

function scanDOMForFlexyPe() {
  const scores = { checkout: 0, pass: 0, cart: 0 };
  const html = document.documentElement.innerHTML.toLowerCase();

  // Root elements or data attributes (typically checkout integrations)
  if (html.includes('flexype-root') || html.includes('data-flexype')) {
    scores.checkout += 3;
  }

  if (html.includes('flexype-checkout') || html.includes('flexype checkout')) scores.checkout += 3;
  if (html.includes('flexypass') || html.includes('flexy-pass')) scores.pass += 3;
  if (html.includes('flexycart') || html.includes('flexy-cart')) scores.cart += 3;
  
  const scripts = document.querySelectorAll('script');
  scripts.forEach(script => {
    const src = script.src.toLowerCase();
    if (src.includes('flexype')) {
       if (src.includes('checkout')) scores.checkout += 4;
       if (src.includes('pass')) scores.pass += 4;
       if (src.includes('cart')) scores.cart += 4;
    }
  });

  return scores;
}

function getCurrentPageType(storeInfo) {
  const path = window.location.pathname.toLowerCase();
  if (path === '/' || path === '') return 'Home';
  if (path.includes('/products/')) return 'Product';
  if (path.includes('/collections/')) return 'Collection';
  if (path.includes('/cart')) return 'Cart';
  if (path.includes('/checkouts/')) return 'Checkout';
  
  if (storeInfo && storeInfo.currentPageFallback) {
      return storeInfo.currentPageFallback;
  }
  return 'Other';
}
