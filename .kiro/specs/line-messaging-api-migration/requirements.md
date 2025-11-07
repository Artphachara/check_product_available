# Requirements Document

## Introduction

This document specifies the requirements for migrating the Product Availability Monitor from LINE Notify (end of service) to LINE Messaging API. The system shall enable users to receive push notifications via their LINE Official Account when monitored products become available.

## Glossary

- **System**: The Product Availability Monitor application
- **LINE Messaging API**: LINE's official API for sending messages through Official Accounts
- **Official Account (OA)**: A LINE business account that can send messages to users
- **User**: A person monitoring products who wants to receive LINE notifications
- **Channel Access Token**: Authentication credential for LINE Messaging API
- **Channel Secret**: Secret key for verifying LINE webhook requests
- **User ID**: Unique identifier for a LINE user who has added the Official Account
- **Webhook**: HTTP endpoint that receives events from LINE platform
- **Push Message**: One-way message sent from the system to a LINE user

## Requirements

### Requirement 1

**User Story:** As a user, I want to register my LINE account with the monitoring system, so that I can receive notifications when products become available

#### Acceptance Criteria

1. WHEN a user adds the Official Account as a friend on LINE, THE System SHALL receive a follow event via webhook
2. WHEN the System receives a follow event, THE System SHALL store the user's LINE User ID
3. THE System SHALL provide a web interface for users to link their LINE account using a registration code
4. WHEN a user enters a valid registration code, THE System SHALL associate their browser session with their LINE User ID
5. THE System SHALL display the user's LINE registration status in the web interface

### Requirement 2

**User Story:** As a user, I want to receive LINE messages when products become available, so that I can purchase them immediately

#### Acceptance Criteria

1. WHEN a monitored product changes from "Out of Stock" to "Available", THE System SHALL send a push message to all registered LINE users
2. THE System SHALL include the product name in the notification message
3. THE System SHALL include a direct purchase link in the notification message
4. THE System SHALL include a timestamp in the notification message
5. IF the LINE Messaging API call fails, THEN THE System SHALL log the error and continue monitoring

### Requirement 3

**User Story:** As a user, I want to test my LINE notification setup, so that I can verify it works before products become available

#### Acceptance Criteria

1. THE System SHALL provide a test notification button in the web interface
2. WHEN a registered user clicks the test button, THE System SHALL send a test message to their LINE account
3. IF the user is not registered, THEN THE System SHALL display an error message indicating registration is required
4. THE System SHALL display success or failure feedback after sending the test notification

### Requirement 4

**User Story:** As a system administrator, I want to configure LINE Messaging API credentials, so that the system can authenticate with LINE platform

#### Acceptance Criteria

1. THE System SHALL accept a Channel Access Token via configuration interface
2. THE System SHALL accept a Channel Secret via configuration interface
3. THE System SHALL validate that credentials are configured before attempting to send messages
4. THE System SHALL store credentials securely in the data file
5. THE System SHALL provide an API endpoint to update LINE Messaging API credentials

### Requirement 5

**User Story:** As a user, I want to unregister my LINE account, so that I can stop receiving notifications

#### Acceptance Criteria

1. THE System SHALL provide an unregister button in the web interface
2. WHEN a user clicks unregister, THE System SHALL remove their LINE User ID from storage
3. WHEN a user unfollows the Official Account on LINE, THE System SHALL receive an unfollow event via webhook
4. WHEN the System receives an unfollow event, THE System SHALL remove the user's LINE User ID from storage
5. THE System SHALL update the web interface to reflect the unregistered status

### Requirement 6

**User Story:** As a developer, I want the system to handle LINE webhook events, so that user registration and unregistration work automatically

#### Acceptance Criteria

1. THE System SHALL expose a webhook endpoint at `/webhook/line`
2. WHEN LINE sends a webhook request, THE System SHALL verify the signature using the Channel Secret
3. IF the signature is invalid, THEN THE System SHALL reject the request with a 401 status code
4. THE System SHALL process follow events to register users
5. THE System SHALL process unfollow events to unregister users
6. THE System SHALL respond to LINE webhook requests with a 200 status code

### Requirement 7

**User Story:** As a user, I want a simple registration flow, so that I can easily link my LINE account without complex setup

#### Acceptance Criteria

1. WHEN a user adds the Official Account on LINE, THE System SHALL send them a welcome message with a registration code
2. THE System SHALL generate a unique 6-character registration code for each new follower
3. THE System SHALL display the registration code in the LINE message
4. THE System SHALL accept the registration code in the web interface
5. WHEN a valid code is entered, THE System SHALL link the browser session to the LINE User ID within 5 seconds
