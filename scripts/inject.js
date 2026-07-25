(function() {
  function extractStoreInfo() {
    const info = {
      shopName: null,
      currency: null,
      country: null,
      locale: null,
      shopifyDomain: null,
      themeName: null,
      currentPageFallback: null
    };

    if (window.Shopify) {
      info.shopifyDomain = window.Shopify.shop || null;
      info.country = window.Shopify.country || null;
      info.locale = window.Shopify.locale || null;
      
      if (window.Shopify.currency && window.Shopify.currency.active) {
        info.currency = window.Shopify.currency.active;
      }
      
      if (window.Shopify.theme) {
        info.themeName = window.Shopify.theme.name || window.Shopify.theme.id || null;
      }
    }
    
    if (window.meta && window.meta.page) {
       info.currentPageFallback = window.meta.page.pageType || null;
    }

    const metaTitle = document.querySelector('meta[property="og:site_name"]');
    if (metaTitle) {
      info.shopName = metaTitle.content;
    } else {
      info.shopName = document.title.split('-')[0].trim();
    }

    return info;
  }

  function detectFlexyPeProducts() {
    const scores = {
      checkout: 0,
      pass: 0,
      cart: 0
    };

    const keys = Object.keys(window);
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i].toLowerCase();
      if (key.includes('flexype') || key.includes('flexy')) {
        if (key.includes('checkout')) scores.checkout += 5;
        if (key.includes('pass')) scores.pass += 5;
        if (key.includes('cart')) scores.cart += 5;
      }
    }

    if (window.performance && window.performance.getEntriesByType) {
      const resources = window.performance.getEntriesByType('resource');
      resources.forEach(res => {
        const url = res.name.toLowerCase();
        if (url.includes('flexy')) {
          if (url.includes('checkout')) scores.checkout += 2;
          if (url.includes('pass')) scores.pass += 2;
          if (url.includes('cart')) scores.cart += 2;
          if (url.includes('api.flexype')) scores.checkout += 2; // Generic API call implies checkout usually
        }
      });
    }

    return scores;
  }

  function detectThirdPartyApps() {
    const apps = new Set();
    const allScripts = document.querySelectorAll('script[src]');
    
    allScripts.forEach(script => {
      try {
        const url = new URL(script.src);
        const host = url.hostname;
        
        if (!host.includes('shopify.com') && !host.includes('google') && !host.includes('facebook') && host !== window.location.hostname && url.protocol !== 'chrome-extension:') {
           const parts = host.split('.');
           const mainDomain = parts.length > 2 ? parts[parts.length - 2] : parts[0];
           if (mainDomain && mainDomain !== 'flexype') {
             apps.add(mainDomain);
           }
        }
      } catch (e) {
        // Suppress invalid URL errors during scanning
      }
    });

    return Array.from(apps);
  }

  const data = {
    storeInfo: extractStoreInfo(),
    flexypeProducts: detectFlexyPeProducts(),
    thirdPartyApps: detectThirdPartyApps()
  };

  window.postMessage({
    type: 'FLEXYPE_INSPECTOR_DATA',
    payload: data
  }, '*');
})();
