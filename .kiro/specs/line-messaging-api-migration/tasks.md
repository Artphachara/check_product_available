# Implementation Plan

- [x] 1. Create LINE Messaging API client





  - Create `src/lineMessaging.js` with LineMessagingClient class
  - Implement sendPushMessage method to call LINE API
  - Implement sendProductAvailableNotification with formatted message
  - Implement sendWelcomeMessage with registration code
  - Implement sendTestNotification method
  - Add error handling for API failures
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 3.2, 3.3, 7.3_

- [x] 2. Create registration service





  - Create `src/registrationService.js` with RegistrationService class
  - Implement generateRegistrationCode to create 6-character alphanumeric codes
  - Implement createPendingRegistration to store code with expiry
  - Implement linkUserWithCode to validate and retrieve userId by code
  - Implement registerUser to add user to registered list
  - Implement unregisterUser to remove user from registered list
  - Implement getRegisteredUsers to retrieve all registered user IDs
  - Implement isUserRegistered to check registration status
  - Implement cleanupExpiredCodes to remove codes older than 10 minutes
  - _Requirements: 1.2, 1.4, 5.2, 5.4, 7.2, 7.5_

- [x] 3. Update storage schema for LINE Messaging API





  - Modify `src/storage.js` to add lineMessaging config structure
  - Add lineUsers.registered array to store registered user IDs
  - Add lineUsers.pending array to store pending registrations with codes
  - Implement methods to save/load LINE configuration
  - Implement methods to save/load registered users
  - Implement methods to save/load pending registrations
  - _Requirements: 1.2, 4.4, 5.4, 7.2_
-

- [x] 4. Create webhook handler




  - Create `src/webhookHandler.js` with WebhookHandler class
  - Implement verifySignature using HMAC-SHA256 with channel secret
  - Implement handleEvents to process array of webhook events
  - Implement handleFollowEvent to generate code, register user, and send welcome message
  - Implement handleUnfollowEvent to unregister user
  - Add error handling and logging for webhook processing
  - _Requirements: 6.2, 6.3, 6.4, 6.5, 7.1, 7.2_

- [x] 5. Add webhook endpoint to server




  - Add POST /webhook/line endpoint in `src/server.js`
  - Extract and verify LINE signature from x-line-signature header
  - Return 401 if signature verification fails
  - Process webhook events using WebhookHandler
  - Return 200 OK response to LINE platform
  - Add error handling and logging
  - _Requirements: 6.1, 6.2, 6.3, 6.6_

- [x] 6. Add registration API endpoints





  - Add POST /api/line/register endpoint to validate and link registration code
  - Add GET /api/line/status endpoint to check registration status
  - Add DELETE /api/line/unregister endpoint to unregister user
  - Store session-to-userId mapping (use in-memory Map for simplicity)
  - Return appropriate success/error responses
  - _Requirements: 1.3, 1.4, 1.5, 5.1, 5.2, 5.5, 7.4, 7.5_
-

- [x] 7. Update notification configuration endpoints




  - Modify GET /api/notifications/config to return LINE Messaging API status
  - Modify PUT /api/notifications/config to accept channelAccessToken and channelSecret
  - Validate that credentials are provided before saving
  - Store credentials using updated storage methods
  - Return configuration status without exposing full credentials
  - _Requirements: 4.1, 4.2, 4.5_


- [x] 8. Update monitor to use LINE Messaging API




  - Modify `src/monitor.js` to import lineMessaging instead of notification
  - Update status change detection to call LINE Messaging API for registered users
  - Loop through all registered users and send push messages
  - Handle LINE API failures gracefully without stopping monitoring
  - Keep existing SSE notifications working
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 9. Update web interface for registration flow




  - Modify `public/index.html` to replace LINE Notify token input with registration UI
  - Add registration code input field and register button
  - Add registered status display with test and unregister buttons
  - Add link to Official Account (placeholder for actual OA ID)
  - Update `public/app.js` to handle registration flow
  - Implement checkRegistrationStatus function to call GET /api/line/status
  - Implement registerWithCode function to call POST /api/line/register
  - Implement unregister function to call DELETE /api/line/unregister
  - Implement sendTestNotification function to call POST /api/notifications/test
  - Update UI to show/hide sections based on registration status
  - Add error handling and user feedback for all actions
  - _Requirements: 1.3, 1.4, 1.5, 3.1, 3.2, 3.3, 5.1, 5.2, 5.5, 7.4_

- [x] 10. Update test notification endpoint





  - Modify POST /api/notifications/test to work with LINE Messaging API
  - Check if user is registered before sending test
  - Get userId from session mapping
  - Call lineMessaging.sendTestNotification with userId
  - Return appropriate success/error response
  - _Requirements: 3.1, 3.2, 3.3_
- [x] 11. Initialize LINE Messaging components in main app




- [ ] 11. Initialize LINE Messaging components in main app

  - Modify `src/index.js` to import new LINE Messaging components
  - Initialize LineMessagingClient with channel access token from config
  - Initialize RegistrationService with storage
  - Initialize WebhookHandler with channel secret, registration service, and messaging client
  - Pass webhook handler to server
  - Set up periodic cleanup of expired registration codes (every 5 minutes)
  - _Requirements: 4.1, 4.3, 7.2_


- [x] 12. Update documentation



  - Update README.md to replace LINE Notify instructions with LINE Messaging API setup
  - Document how to create LINE Official Account and get credentials
  - Document the registration flow for users
  - Document new webhook endpoint requirements (HTTPS, ngrok for local testing)
  - Document updated API endpoints
  - Add troubleshooting section for LINE Messaging API
  - _Requirements: All_
-

- [x] 13. Add integration tests




  - Write tests for webhook signature verification
  - Write tests for registration code generation and validation
  - Write tests for follow/unfollow event handling
  - Write tests for registration API endpoints
  - Write tests for LINE message sending (mock LINE API)
  - _Requirements: All_
