# Implementation Plan

- [x] 1. Create NotificationService class with LINE API integration
  - Create `src/notification.js` with NotificationService class
  - Implement constructor that accepts configuration object
  - Implement `sendProductAvailableNotification()` method to send formatted messages via LINE Notify API
  - Implement `sendTestNotification()` method for testing setup
  - Implement `validateToken()` method to check token format
  - Implement `isEnabled()` method to check if notifications are active
  - Implement `updateConfig()` method to update notification settings
  - Add proper error handling for LINE API failures (401, 429, 500, timeouts)
  - Format notification messages with emoji, product name, URL, and timestamp
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 4.1, 4.2, 4.3_

- [x] 2. Update StorageService to manage notification configuration
  - Add `loadConfig()` method to read configuration from products.json
  - Add `saveConfig()` method to persist configuration to products.json
  - Initialize default config structure if not present in existing files
  - Ensure backward compatibility with existing products.json files
  - _Requirements: 1.2, 3.4_

- [x] 3. Integrate NotificationService with MonitorService
  - Initialize NotificationService in WebServer constructor
  - Load notification configuration on server startup
  - Add event listener for 'statusChange' events from MonitorService
  - Call NotificationService when products become available (sold-out → available)
  - Ensure notifications don't block the monitoring cycle
  - _Requirements: 2.1, 2.5, 3.2_

- [x] 4. Add REST API endpoints for notification configuration
  - Implement GET /api/notifications/config endpoint to retrieve current settings
  - Mask the LINE token in responses (show only last 6 characters)
  - Implement PUT /api/notifications/config endpoint to update settings
  - Validate token format and enabled flag in PUT requests
  - Implement POST /api/notifications/test endpoint to send test notification
  - Return appropriate success/error responses with descriptive messages
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 3.1, 3.3, 4.1, 4.4, 4.5_

- [x] 5. Update web interface with notification settings UI





  - Add "Notifications" section to index.html with LINE configuration form
  - Add enable/disable toggle switch for notifications
  - Add password-type input field for LINE Notify token
  - Add "Save" button to persist configuration
  - Add "Test Notification" button to verify setup
  - Add status indicator showing if notifications are configured
  - Style the new section to match existing UI design
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [x] 6. Implement frontend JavaScript for notification management





  - Add function to fetch current notification configuration on page load
  - Add function to save notification configuration via API
  - Add function to send test notification via API
  - Display success/error messages using existing toast/alert system
  - Update UI to show masked token (e.g., "****abc123")
  - Handle API errors gracefully with user-friendly messages
  - _Requirements: 5.5_

- [x] 7. Update documentation




  - Add LINE Notify setup instructions to README.md
  - Document how to obtain a LINE Notify token
  - Document the new API endpoints (GET/PUT /api/notifications/config, POST /api/notifications/test)
  - Add example notification message format
  - Document rate limits and limitations
  - _Requirements: All_
