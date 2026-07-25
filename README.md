# FlexyPe Shopify Inspector

The FlexyPe Shopify Inspector is an internal Chrome Extension designed for the Sales and Support teams to quickly inspect Shopify storefronts. It automates the process of identifying existing FlexyPe integrations, third party applications, and store configuration details directly from the browser.

## Features

* Store Information: Extracts core Shopify variables such as Store URL, Shop Name, Base Currency, Country, Locale, Shopify Domain, Theme Name, and Current Page.
* FlexyPe Product Detection: Identifies whether FlexyPe Checkout, FlexyPass, or FlexyCart are actively installed on the store using a **Weighted Scoring Matrix**. Instead of relying on a fragile single boolean check, the engine assigns points based on various signals (e.g., +5 for global objects, +4 for script URLs, +2 for network API calls). A product is only marked as "Detected" if its aggregate score surpasses a predetermined threshold. This guarantees robustness against minor structural changes like Webpack bundling or filename alterations.
* Disabled Integration Detection: Scans the raw HTML for commented out FlexyPe snippets and hidden DOM elements, allowing support teams to identify if a merchant has temporarily disabled or improperly removed the integration.
* Third Party Apps: Lists prominent third party scripts injected into the store to help understand the merchant's technology stack.

## Architecture

The extension is built using Chrome Extension Manifest V3 and operates entirely within the browser without requiring any backend API services. 

It utilizes a three part architecture to bypass Chrome's isolated world security model:
1. Popup UI: A high contrast, custom HTML and CSS interface that triggers the scan and renders the extracted data.
2. Content Script: Injected into the active tab to scan the DOM for HTML comments and hidden elements.
3. Injected Script: Dynamically appended to the page's head by the Content Script to run in the main world context, granting it access to native window.Shopify variables and the Performance API.

## Installation and Usage

1. Open Google Chrome and navigate to chrome://extensions/
2. Enable Developer mode using the toggle in the top right corner.
3. Click the Load unpacked button.
4. Select the flexype-inspector directory.
5. Navigate to any Shopify store.
6. Click the FlexyPe Inspector extension icon in your browser toolbar to run the scan.
