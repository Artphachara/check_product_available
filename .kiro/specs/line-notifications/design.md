# LINE Notifications Design Document

## Overview

This design integrates LINE Notify API into the existing Product Availability Monitor to send real-time push notifications when products become available. The implementation uses the LINE Notify API (https://notify-bot.line.me/doc/en/) which provides a simple HTTP-based interface for sending messages.

## Architecture

### Component Integration

The LINE notification feature integrates with the existing architecture:

```
MonitorService (existing)
    ↓ (emits statusChange event)
NotificationService (new)
    ↓ (sends HTTP request)
LINE Notify API
    ↓
User's LINE Account
```

### Key Design Decisions

1. **Separate Service**: Create a dedicated `NotificationService` class to handle LINE API communication, keeping concerns separated
2. **Event-Driven**: Hook into existing `statusChange` events from `MonitorService` rather than modifying monitoring logic
3. **Configuration Storage**: Store LINE token in the existing `products.json` file under a new `config` section
4. **Non-Blocking**: LINE API calls should not block the monitoring cycle - use async/await with error handling
5. **Graceful Degradation**: If LINE notifications fail, log the error but continue monitoring

## Components and Interfaces

### NotificationService Class

**Location**: `src/notification.js`

**Responsibilities**:
- Send notifications via LINE Notify API
- Validate LINE access tokens
- Format notification messages
- Handle API errors gracefully

**Public Methods**:
```javascript
class NotificationService {
  constructor(config = {})
  async sendProductAvailableNotification(productData)
  async sendTestNotification()
  async validateToken(token)
  isEnabled()
  updateConfig(config)
}
```

**Configuration Object**:
```javascript
{
  enabled: boolean,
  lineNotifyToken: string
}
```

### LINE Notify API Integration

**Endpoint**: `https://notify-api.line.me/api/notify`

**Authentication**: Bearer token in Authorization header

**Request Format**:
```javascript
{
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/x-www-form-urlencoded'
  },
  body: 'message=...'
}
```

**Message Format**:
```
🎉 Product Available!

[Product Name]

🔗 Buy now: [URL]

⏰ Detected at: [Timestamp]
```

### Storage Service Updates

**Location**: `src/storage.js`

Add methods to manage notification configuration:

```javascript
async loadConfig()
async saveConfig(config)
```

**Data Structure** (in `products.json`):
```json
{
  "products": [...],
  "statusHistory": [...],
  "config": {
    "notifications": {
      "line": {
        "enabled": false,
        "token": ""
      }
    }
  }
}
```

### WebServer API Endpoints

**Location**: `src/server.js`

Add new REST endpoints:

1. **GET /api/notifications/config** - Get notification configuration (without exposing full token)
2. **PUT /api/notifications/config** - Update notification configuration
3. **POST /api/notifications/test** - Send test notification

### Web Interface Updates

**Location**: `public/index.html`, `public/app.js`, `public/styles.css`

Add a new "Notifications" section with:
- Enable/disable toggle
- LINE token input field (password type)
- Save button
- Test notification button
- Status indicator (configured/not configured)

## Data Models

### Notification Configuration

```javascript
{
  enabled: boolean,        // Whether notifications are enabled
  lineNotifyToken: string  // LINE Notify access token
}
```

### Product Notification Data

```javascript
{
  productName: string,     // Name of the product
  url: string,            // Product URL
  oldStatus: string,      // Previous status
  newStatus: string,      // New status
  timestamp: string       // ISO 8601 timestamp
}
```

## Error Handling

### LINE API Errors

1. **401 Unauthorized**: Invalid token - log error, disable notifications, notify user via web interface
2. **429 Rate Limited**: Too many requests - log warning, skip this notification
3. **500 Server Error**: LINE service issue - log error, retry once after 5 seconds
4. **Network Timeout**: Set 10-second timeout, log error if exceeded

### Configuration Errors

1. **Invalid Token Format**: Reject with validation error message
2. **Missing Token**: Allow saving but warn that notifications won't work
3. **Storage Errors**: Log error, return 500 status to client

## Testing Strategy

### Unit Tests

1. NotificationService message formatting
2. Token validation logic
3. Error handling for various API responses
4. Configuration persistence

### Integration Tests

1. End-to-end notification flow (mock LINE API)
2. Configuration API endpoints
3. Event listener integration with MonitorService

### Manual Testing

1. Obtain real LINE Notify token from https://notify-bot.line.me/
2. Configure token in web interface
3. Trigger status change by monitoring a product
4. Verify notification received on LINE
5. Test error scenarios (invalid token, network failure)

## Security Considerations

1. **Token Storage**: Store token in plain text in `products.json` (acceptable for local use; note in documentation)
2. **Token Exposure**: Never return full token in API responses (return masked version like "****abc123")
3. **Input Validation**: Validate token format before saving
4. **HTTPS**: LINE Notify API requires HTTPS (handled by axios)

## Implementation Notes

### Dependencies

- **axios**: Already installed, will be used for HTTP requests to LINE API
- **querystring**: Node.js built-in, for URL-encoding form data

### LINE Notify Token Setup

Users must:
1. Visit https://notify-bot.line.me/
2. Log in with LINE account
3. Generate a personal access token
4. Copy token into the web interface

### Rate Limits

LINE Notify has rate limits:
- 1000 calls per hour per token
- For typical use (5 products, 60-second intervals), this is more than sufficient

## Migration Path

Since this is a new feature:
1. Existing `products.json` files will work without modification
2. On first load, if no `config` section exists, create it with default values
3. No breaking changes to existing functionality
