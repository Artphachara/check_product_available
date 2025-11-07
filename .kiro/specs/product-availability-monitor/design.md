# Design Document: Product Availability Monitor

## Overview

The Product Availability Monitor is a Node.js application that periodically checks product availability on Toylaxy.com and notifies users when out-of-stock products become available. The system uses web scraping to detect availability status changes and provides a simple web-based interface for managing monitored products.

## Architecture

### Technology Stack

- **Runtime**: Node.js (v18+)
- **Web Framework**: Express.js for the web server
- **Scraping**: Axios for HTTP requests, Cheerio for HTML parsing
- **Storage**: JSON file-based persistence (products.json)
- **Frontend**: HTML/CSS/JavaScript with real-time updates via Server-Sent Events (SSE)
- **Scheduler**: node-cron for periodic checks

### System Components

```
┌─────────────────────────────────────────────────────────┐
│                     Web Browser (UI)                     │
│  - Product List Display                                  │
│  - Add/Remove Products                                   │
│  - Real-time Status Updates (SSE)                        │
└────────────────┬────────────────────────────────────────┘
                 │ HTTP / SSE
┌────────────────▼────────────────────────────────────────┐
│                   Express Web Server                     │
│  - REST API Endpoints                                    │
│  - Static File Serving                                   │
│  - SSE Event Stream                                      │
└────────────────┬────────────────────────────────────────┘
                 │
┌────────────────▼────────────────────────────────────────┐
│                  Monitor Service                         │
│  - Scheduled Checks (node-cron)                          │
│  - Status Change Detection                               │
│  - Event Broadcasting                                    │
└────────────────┬────────────────────────────────────────┘
                 │
┌────────────────▼────────────────────────────────────────┐
│                  Scraper Service                         │
│  - HTTP Request Handler (Axios)                          │
│  - HTML Parser (Cheerio)                                 │
│  - Availability Detection Logic                          │
└────────────────┬────────────────────────────────────────┘
                 │
┌────────────────▼────────────────────────────────────────┐
│                  Storage Service                         │
│  - JSON File Read/Write                                  │
│  - Product List Management                               │
│  - Status History Logging                                │
└─────────────────────────────────────────────────────────┘
```

## Components and Interfaces

### 1. Storage Service (`storage.js`)

Manages persistent storage of monitored products and their status history.

**Interface:**
```javascript
class StorageService {
  loadProducts()           // Returns: Array<Product>
  saveProducts(products)   // Params: Array<Product>
  addProduct(product)      // Params: Product, Returns: boolean
  removeProduct(url)       // Params: string (URL)
  updateStatus(url, status, timestamp) // Params: string, string, Date
  getStatusHistory()       // Returns: Array<StatusChange>
}
```

### 2. Scraper Service (`scraper.js`)

Fetches and parses product pages to determine availability status.

**Interface:**
```javascript
class ScraperService {
  async checkAvailability(url)  // Returns: { available: boolean, productName: string, error?: string }
  validateUrl(url)              // Returns: boolean
}
```

**Availability Detection Logic:**
- Parse the product page HTML
- Look for "Add to Cart" button or similar purchase indicators (status: available)
- Look for "Sold Out" or unavailable indicators (status: sold-out)
- Return available: true when product can be purchased, available: false when sold out
- Check for specific CSS classes or data attributes that indicate stock status

### 3. Monitor Service (`monitor.js`)

Orchestrates periodic checks and manages the monitoring lifecycle.

**Interface:**
```javascript
class MonitorService {
  start(intervalSeconds)        // Start monitoring with specified interval
  stop()                        // Stop monitoring
  checkAll()                    // Manually trigger check for all products
  on(event, callback)           // Event emitter for status changes
}
```

**Events:**
- `statusChange`: Emitted when a product's availability changes
- `checkComplete`: Emitted after each monitoring cycle
- `error`: Emitted when a check fails

### 4. Web Server (`server.js`)

Provides REST API and serves the frontend interface.

**API Endpoints:**
```
GET  /api/products          - Get all monitored products
POST /api/products          - Add a new product (body: { url })
DELETE /api/products/:url   - Remove a product
POST /api/check             - Trigger manual check
GET /api/events             - SSE endpoint for real-time updates
GET /api/config             - Get current configuration
PUT /api/config             - Update configuration (body: { checkInterval })
```

### 5. Frontend (`public/index.html`, `public/app.js`, `public/styles.css`)

Single-page application for user interaction.

**Features:**
- Product list table with status indicators
- Add product form with URL validation
- Remove product buttons
- Manual check trigger button
- Real-time status updates via SSE
- Configuration panel for check interval
- Notification display area
- Last check timestamp display
- Visual indicators for available/sold-out/unknown states

## Data Models

### Product
```javascript
{
  url: string,              // Product URL
  productName: string,      // Product name (scraped from page)
  status: string,           // "available" | "sold-out" | "unknown"
  lastChecked: Date,        // Timestamp of last check
  addedAt: Date            // When product was added to monitor list
}
```

### StatusChange
```javascript
{
  url: string,
  productName: string,
  oldStatus: string,
  newStatus: string,
  timestamp: Date
}
```

### Configuration
```javascript
{
  checkInterval: number     // Seconds between checks (30-300)
}
```

## Error Handling

### Network Errors
- Retry logic: Skip failed checks and retry on next interval
- Log errors with timestamps
- Display error status in UI without stopping monitoring
- Maintain last known status until successful check

### Parsing Errors
- If HTML structure changes, mark status as "unknown"
- Log parsing failures for debugging
- Continue monitoring other products

### Validation Errors
- Validate URLs before adding (must be toylaxy.com domain)
- Prevent duplicate URLs
- Enforce 5-product limit
- Return clear error messages to frontend

### Storage Errors
- Handle file read/write failures gracefully
- Create products.json if it doesn't exist
- Validate JSON structure on load
- Backup data before writes

## Testing Strategy

### Unit Tests
- Storage service: CRUD operations, file handling
- Scraper service: URL validation, HTML parsing logic
- Monitor service: Event emission, scheduling logic

### Integration Tests
- API endpoints: Request/response validation
- End-to-end flow: Add product → Check → Status change → Notification

### Manual Testing
- Test with actual Toylaxy URLs (both available and out-of-stock)
- Verify SSE connection stability
- Test UI responsiveness and real-time updates
- Validate check interval configuration

## Implementation Notes

### Web Scraping Considerations
- Use appropriate User-Agent headers to avoid blocking
- Implement rate limiting to be respectful to the target website
- Handle dynamic content if JavaScript rendering is required (may need Puppeteer if Cheerio insufficient)
- Monitor for HTML structure changes that could break parsing

### Performance
- Stagger checks if monitoring multiple products to avoid simultaneous requests
- Cache product names to reduce unnecessary parsing
- Limit status history to last 100 entries to prevent unbounded growth

### Security
- Sanitize URLs before storage
- Validate all user inputs
- Use CORS appropriately if needed
- Don't expose sensitive configuration in frontend

### Scalability Considerations
- Current design supports 5 products (as per requirements)
- File-based storage is sufficient for this scale
- For larger scale, consider database migration (SQLite, MongoDB)
