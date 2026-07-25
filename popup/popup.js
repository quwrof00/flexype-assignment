document.addEventListener('DOMContentLoaded', () => {
  const rescanBtn = document.getElementById('rescan-btn');
  const statusBadge = document.getElementById('status-badge');

  rescanBtn.addEventListener('click', scanPage);
  scanPage();

  function scanPage() {
    statusBadge.className = 'badge scanning';
    statusBadge.textContent = 'Scanning...';

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const activeTab = tabs[0];
      if (!activeTab || !activeTab.url.startsWith('http')) {
        updateUIWithError('Cannot scan this page.');
        return;
      }

      chrome.tabs.sendMessage(activeTab.id, { action: 'SCAN_PAGE' }, (response) => {
        if (chrome.runtime.lastError) {
          chrome.scripting.executeScript({
            target: { tabId: activeTab.id },
            files: ['scripts/content.js']
          }, () => {
            if (chrome.runtime.lastError) {
              updateUIWithError('Cannot inject script into this page. (Extensions cannot run on chrome:// URLs)');
              return;
            }
            
            setTimeout(() => {
              chrome.tabs.sendMessage(activeTab.id, { action: 'SCAN_PAGE' }, (retryResponse) => {
                if (chrome.runtime.lastError) {
                  updateUIWithError('Failed to communicate with page after injection.');
                } else if (retryResponse) {
                  updateUI(retryResponse);
                  statusBadge.className = 'badge success';
                  statusBadge.textContent = 'Scan Complete';
                }
              });
            }, 100);
          });
          return;
        }

        if (response) {
          updateUI(response);
          statusBadge.className = 'badge success';
          statusBadge.textContent = 'Scan Complete';
        }
      });
    });
  }

  function updateUIWithError(message) {
    statusBadge.className = 'badge danger';
    statusBadge.textContent = 'Error';
    
    document.getElementById('store-info-container').innerHTML = `<div class="info-item"><span class="value" style="color:var(--danger)">${message}</span></div>`;
  }

  function updateUI(data) {
    renderStoreInfo(data.storeInfo);
    renderFlexyPeProducts(data.flexypeProducts);
    renderDisabledIntegrations(data.disabledIntegrations);
    renderThirdPartyApps(data.thirdPartyApps);
  }

  function renderStoreInfo(info) {
    const container = document.getElementById('store-info-container');
    container.innerHTML = '';

    const fields = [
      { label: 'Store URL', value: info.url },
      { label: 'Shop Name', value: info.shopName },
      { label: 'Base Currency', value: info.currency },
      { label: 'Country', value: info.country },
      { label: 'Locale', value: info.locale },
      { label: 'Shopify Domain', value: info.shopifyDomain },
      { label: 'Theme Name', value: info.themeName },
      { label: 'Current Page', value: info.currentPage }
    ];

    fields.forEach(field => {
      const div = document.createElement('div');
      div.className = 'info-item';
      div.innerHTML = `
        <span class="label">${field.label}</span>
        <span class="value ${field.value ? '' : 'placeholder'}">${field.value || 'N/A'}</span>
      `;
      container.appendChild(div);
    });
  }

  function renderFlexyPeProducts(products) {
    const container = document.getElementById('flexype-products-container');
    container.innerHTML = '';

    const productsList = [
      { key: 'checkout', name: 'FlexyPe Checkout' },
      { key: 'pass', name: 'FlexyPass' },
      { key: 'cart', name: 'FlexyCart' }
    ];

    productsList.forEach(p => {
      const isDetected = products[p.key];
      
      const div = document.createElement('div');
      div.className = 'product-item';
      
      let badgeHtml = isDetected 
        ? `<span class="badge success">Detected</span>`
        : `<span class="badge grey">Not Detected</span>`;

      div.innerHTML = `
        <div class="product-info">
          <span class="product-name">${p.name}</span>
          ${badgeHtml}
        </div>
      `;
      container.appendChild(div);
    });
  }

  function renderDisabledIntegrations(integrations) {
    const container = document.getElementById('disabled-integrations-container');
    container.innerHTML = '';

    if (!integrations || integrations.length === 0) {
      container.innerHTML = `<div class="empty-state">No disabled or commented FlexyPe integrations found.</div>`;
      return;
    }

    integrations.forEach(integration => {
      const div = document.createElement('div');
      div.className = 'disabled-item';
      
      const title = document.createElement('strong');
      title.textContent = integration.type === 'comment' ? 'Commented HTML/JS' : 'Disabled Element';
      
      const code = document.createElement('code');
      let codeText = integration.snippet || '';
      if (codeText.length > 200) {
        codeText = codeText.substring(0, 200) + '...';
      }
      code.textContent = codeText;
      
      div.appendChild(title);
      div.appendChild(code);
      container.appendChild(div);
    });
  }

  function renderThirdPartyApps(apps) {
    const container = document.getElementById('apps-container');
    container.innerHTML = '';

    if (!apps || apps.length === 0) {
      container.innerHTML = `<div class="empty-state">No prominent third-party apps detected.</div>`;
      return;
    }

    apps.forEach(app => {
      const span = document.createElement('span');
      span.className = 'tag';
      span.textContent = app;
      container.appendChild(span);
    });
  }
});
