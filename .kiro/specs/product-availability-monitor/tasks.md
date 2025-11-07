# Implementation Plan

- [x] 1. Set up project structure and dependencies





  - Create package.json with required dependencies (express, axios, cheerio, node-cron)
  - Create directory structure (src/, public/, data/)
  - Initialize configuration file for default settings
  - _Requirements: 1.1, 1.2, 4.4_

- [x] 2. Implement Storage Service





  - Create StorageService class with JSON file read/write operations
  - Implement loadProducts() method to read from products.json
  - Implement saveProducts() method to write to products.json with error handling
  - Implement addProduct() method with duplicate checking and 5-product limit validation
  - Implement removeProduct() method to delete products by URL
  - Implement updateStatus() method to update product status and timestamp
  - Implement getStatusHistory() method to retrieve status change log
  - Add file creation logic if products.json doesn't exist
  - _Requirements: 1.2, 4.1, 4.2, 4.3, 4.4, 4.5_

- [x] 3. Implement Scraper Service





  - Create ScraperService class with axios and cheerio integration
  - Implement validateUrl() method to check toylaxy.com domain
  - Implement checkAvailability() method to fetch product page HTML
  - Add HTML parsing logic to extract product name from page
  - Add availability detection logic (check for "Add to Cart" button or stock indicators)
  - Implement error handling for network failures and parsing errors
  - Add User-Agent header configuration to avoid blocking
  - _Requirements: 1.3, 1.4, 2.2, 2.3, 2.4_

- [x] 4. Implement Monitor Service





  - Create MonitorService class extending EventEmitter
  - Implement start() method with node-cron scheduler
  - Implement stop() method to halt scheduled checks
  - Implement checkAll() method to iterate through all products and check availability
  - Add status change detection logic (compare old vs new status)
  - Emit 'statusChange' event when product becomes available from out-of-stock
  - Emit 'checkComplete' event after each monitoring cycle
  - Implement error handling and logging for failed checks
  - Add timestamp tracking for last successful check
  - _Requirements: 2.1, 2.4, 2.5, 3.1, 3.5, 5.3_

- [x] 5. Implement Express Web Server and API endpoints





  - Create Express server with static file serving for public/ directory
  - Implement GET /api/products endpoint to return all monitored products
  - Implement POST /api/products endpoint to add new product with validation
  - Implement DELETE /api/products/:url endpoint to remove product
  - Implement POST /api/check endpoint to trigger manual check
  - Implement GET /api/config endpoint to return current configuration
  - Implement PUT /api/config endpoint to update check interval (30-300 seconds validation)
  - Add request validation and error response handling
  - _Requirements: 1.1, 1.5, 4.1, 4.2, 4.3, 5.3, 5.4, 5.5_

- [x] 6. Implement Server-Sent Events for real-time updates





  - Create GET /api/events SSE endpoint with proper headers
  - Implement event stream connection management
  - Listen to MonitorService events and broadcast to connected clients
  - Send status change notifications with product details
  - Send check complete events with timestamps
  - Handle client disconnections and cleanup
  - _Requirements: 3.1, 3.2, 3.3, 5.1, 5.2_

- [x] 7. Create frontend HTML structure and styling





  - Create index.html with product list table structure
  - Add form for adding new products with URL input
  - Add manual check trigger button
  - Add configuration panel for check interval setting
  - Create notification display area for availability alerts
  - Create styles.css with responsive layout and status indicators
  - Add visual indicators for available/sold-out/unknown/checking states
  - Style notification area to be prominent
  - _Requirements: 1.5, 3.2, 5.2, 5.3, 5.4_

- [x] 8. Implement frontend JavaScript functionality





  - Create app.js with API client functions for all endpoints
  - Implement fetchProducts() to load and display product list
  - Implement addProduct() form handler with URL validation
  - Implement removeProduct() button handlers
  - Implement manual check trigger functionality
  - Implement configuration update functionality
  - Add EventSource connection to /api/events for real-time updates
  - Implement status change notification display logic
  - Add UI updates for status changes within 2 seconds
  - Display last checked timestamp for each product
  - Show visual indicator during checks
  - Handle SSE connection errors and reconnection
  - _Requirements: 1.1, 1.5, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 5.1, 5.2, 5.3, 5.4, 5.5_
-

- [x] 9. Create main application entry point




  - Create index.js to initialize all services
  - Wire StorageService, ScraperService, and MonitorService together
  - Start Express server on configured port
  - Start MonitorService with default check interval
  - Add graceful shutdown handling
  - Add startup logging and configuration display
  - _Requirements: 2.1, 4.4, 5.4_


- [x] 10. Add integration tests




  - Write tests for API endpoints using supertest
  - Test add/remove product flows
  - Test manual check trigger
  - Test configuration updates
  - Test SSE connection and event delivery
  - _Requirements: All requirements_
