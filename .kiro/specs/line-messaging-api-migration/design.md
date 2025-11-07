# Design Document: LINE Messaging API Migration

## Overview

This design migrates the notification system from LINE Notify (discontinued) to LINE Messaging API. The solution uses a simple registration code flow where users add the Official Account on LINE, receive a code, and enter it in the web interface to link their account.

## Architecture

### High-Level Flow

```
User adds OA on LINE → Webhook receives follow event → Generate registration code
                                                      ↓
                                              Send code via LINE message
                                                      ↓
User enters code in web UI → Validate code → Link session to LINE User ID
                                                      ↓
Product becomes available → Send push message to all registered users
```

### Components

1. **LINE Webhook Handler** - Receives and processes LINE platform events
2. **Registration Service** - Manages user registration codes and linking
3. **LINE Messaging Client** - Sends push messages via LINE Messaging API
4. **Configuration Manager** - Stores and retrieves LINE credentials
5. **Web API Endpoints** - Handles registration, testing, and configuration

## Components and Interfaces

### 1. LINE Messaging Client (`src/lineMessaging.js`)

Replaces the existing `notification.js` with LINE Messaging API integration.

```javascript
class LineMessagingClient {
  constructor(channelAccessToken) {
    this.channelAccessToken = channelAccessToken;
    this.apiUrl = 'https://api.line.me/v2/bot/message/push';
  }

  async sendPushMessage(userId, message) {
    // Send push message to specific user
  }

  async sendProductAvailableNotification(userId, product) {
    // Format and send product availability notification
  }

  async sendWelcomeMessage(userId, registrationCode) {
    // Send welcome message with registration code
  }

  async sendTestNotification(userId) {
    // Send test notification
  }
}
```

### 2. Webhook Handler (`src/webhookHandler.js`)

New component to handle LINE webhook events.

```javascript
class WebhookHandler {
  constructor(channelSecret, registrationService, lineMessagingClient) {
    this.channelSecret = channelSecret;
    this.registrationService = registrationService;
    this.lineMessagingClient = lineMessagingClient;
  }

  verifySignature(body, signature) {
    // Verify webhook signature using HMAC-SHA256
  }

  async handleEvents(events) {
    // Process array of webhook events
  }

  async handleFollowEvent(event) {
    // Generate code, store user, send welcome message
  }

  async handleUnfollowEvent(event) {
    // Remove user from registration
  }
}
```

### 3. Registration Service (`src/registrationService.js`)

New component to manage user registration and linking.

```javascript
class RegistrationService {
  constructor(storage) {
    this.storage = storage;
  }

  generateRegistrationCode() {
    // Generate 6-character alphanumeric code
  }

  async createPendingRegistration(userId, code) {
    // Store pending registration with expiry (10 minutes)
  }

  async linkUserWithCode(code) {
    // Find pending registration by code and return userId
  }

  async registerUser(userId) {
    // Add user to registered users list
  }

  async unregisterUser(userId) {
    // Remove user from registered users list
  }

  async getRegisteredUsers() {
    // Get all registered LINE user IDs
  }

  async isUserRegistered(userId) {
    // Check if user is registered
  }

  cleanupExpiredCodes() {
    // Remove expired registration codes (>10 minutes old)
  }
}
```

### 4. Updated Storage Schema (`src/storage.js`)

Extend existing storage to include LINE Messaging API data.

```javascript
// New data structure
{
  products: [...], // existing
  config: {
    checkInterval: 60,
    lineMessaging: {
      channelAccessToken: "...",
      channelSecret: "...",
      enabled: true
    }
  },
  lineUsers: {
    registered: ["U1234567890abcdef", "U0987654321fedcba"],
    pending: [
      {
        userId: "U1234567890abcdef",
        code: "ABC123",
        createdAt: 1699350000000,
        expiresAt: 1699350600000
      }
    ]
  }
}
```

### 5. Updated Server Routes (`src/server.js`)

Add new endpoints and update existing ones.

```javascript
// New webhook endpoint
POST /webhook/line
- Verify signature
- Process follow/unfollow events
- Return 200 OK

// Registration endpoints
POST /api/line/register
Body: { code: "ABC123" }
- Validate code
- Link user to session
- Return success/failure

GET /api/line/status
- Check if current session is linked
- Return registration status

DELETE /api/line/unregister
- Unregister current user
- Return success

// Updated notification endpoints
GET /api/notifications/config
- Return LINE Messaging API configuration status

PUT /api/notifications/config
Body: { 
  enabled: true,
  channelAccessToken: "...",
  channelSecret: "..."
}
- Update LINE Messaging API credentials

POST /api/notifications/test
- Send test message to registered user
- Return success/failure
```

### 6. Updated Web Interface (`public/index.html`, `public/app.js`)

Modify the notifications section to support registration flow.

```html
<!-- Replace LINE Notify token input with registration UI -->
<div class="notifications-section">
  <h3>LINE Notifications</h3>
  
  <div id="not-registered" style="display: none;">
    <p>To receive LINE notifications:</p>
    <ol>
      <li>Add our Official Account: <a href="https://line.me/R/ti/p/@YOUR_OA_ID" target="_blank">@YOUR_OA_ID</a></li>
      <li>You'll receive a registration code</li>
      <li>Enter the code below:</li>
    </ol>
    <input type="text" id="registration-code" placeholder="Enter 6-digit code">
    <button id="register-btn">Register</button>
  </div>
  
  <div id="registered" style="display: none;">
    <p>✅ LINE notifications are active</p>
    <button id="test-notification-btn">Send Test Notification</button>
    <button id="unregister-btn">Unregister</button>
  </div>
</div>
```

## Data Models

### Registration Code

```javascript
{
  userId: "U1234567890abcdef",  // LINE User ID
  code: "ABC123",                // 6-character code
  createdAt: 1699350000000,      // Timestamp
  expiresAt: 1699350600000       // Expires after 10 minutes
}
```

### LINE User

```javascript
{
  userId: "U1234567890abcdef",   // LINE User ID
  registeredAt: 1699350000000    // Timestamp when registered
}
```

### LINE Configuration

```javascript
{
  channelAccessToken: "...",     // Long-lived channel access token
  channelSecret: "...",          // Channel secret for webhook verification
  enabled: true                  // Enable/disable LINE notifications
}
```

## Message Format

### Welcome Message (sent when user adds OA)

```
Welcome to Product Availability Monitor! 🎉

To link your LINE account, enter this code in the web app:

ABC123

This code expires in 10 minutes.

Visit: http://localhost:3000
```

### Product Available Notification

```
🎉 Product Available!

[Product Name]

🔗 Buy now: https://toylaxy.com/product-url

⏰ Detected at: 2025-11-07 10:30:45
```

### Test Notification

```
✅ Test Notification

Your LINE notifications are working correctly!

You'll receive messages here when monitored products become available.
```

## Error Handling

### Webhook Signature Verification Failure
- Log the error with request details
- Return 401 Unauthorized
- Do not process the event

### LINE API Call Failure
- Log the error with user ID and error message
- Continue processing other users
- Do not crash the application

### Invalid Registration Code
- Return error message to user
- Suggest checking the code or requesting a new one

### Expired Registration Code
- Return error message indicating expiration
- Instruct user to unfollow and re-add the OA for a new code

### Missing Credentials
- Display error in UI indicating setup is incomplete
- Provide instructions to configure credentials
- Disable notification features until configured

## Security Considerations

1. **Webhook Signature Verification**: Always verify LINE webhook signatures using HMAC-SHA256
2. **Credential Storage**: Store channel access token and secret in local file (acceptable for personal use)
3. **Code Expiry**: Registration codes expire after 10 minutes to prevent unauthorized access
4. **HTTPS Requirement**: LINE webhooks require HTTPS in production (use ngrok for local testing)
5. **Rate Limiting**: LINE Messaging API has no strict rate limits for push messages, but implement reasonable delays

## Testing Strategy

### Unit Tests
- Registration code generation and validation
- Webhook signature verification
- Message formatting

### Integration Tests
- Webhook event processing
- Registration flow end-to-end
- Message sending via LINE API
- Configuration updates

### Manual Testing
1. Add Official Account on LINE
2. Receive and verify welcome message with code
3. Enter code in web interface
4. Verify registration status updates
5. Send test notification
6. Trigger product availability notification
7. Unfollow OA and verify unregistration
8. Test with invalid/expired codes

## Migration Path

1. Keep existing LINE Notify code temporarily
2. Add new LINE Messaging API components
3. Update UI to show both options (with deprecation notice for LINE Notify)
4. Test LINE Messaging API thoroughly
5. Remove LINE Notify code after verification
6. Update documentation

## LINE Official Account Setup Requirements

Before implementation, the user needs:

1. **LINE Official Account**: Create at https://manager.line.biz/
2. **LINE Developers Console**: Create a channel at https://developers.line.biz/
3. **Channel Access Token**: Generate long-lived token in console
4. **Channel Secret**: Copy from channel basic settings
5. **Webhook URL**: Set to `https://your-domain.com/webhook/line` (requires HTTPS)
6. **For Local Testing**: Use ngrok to expose localhost with HTTPS

## Limitations

- Webhook requires HTTPS (use ngrok for local development)
- Users must manually add the Official Account
- Registration code expires after 10 minutes
- No message history or two-way communication (push only)
- Requires LINE Official Account setup (more complex than LINE Notify)
