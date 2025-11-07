const crypto = require('crypto');

/**
 * WebhookHandler - Handles LINE webhook events
 * Processes follow/unfollow events and verifies webhook signatures
 */
class WebhookHandler {
  constructor(channelSecret, registrationService, lineMessagingClient) {
    this.channelSecret = channelSecret;
    this.registrationService = registrationService;
    this.lineMessagingClient = lineMessagingClient;
  }

  /**
   * Verify webhook signature using HMAC-SHA256
   * @param {string} body - Raw request body as string
   * @param {string} signature - Signature from x-line-signature header
   * @returns {boolean} - True if signature is valid
   */
  verifySignature(body, signature) {
    try {
      const hash = crypto
        .createHmac('sha256', this.channelSecret)
        .update(body)
        .digest('base64');
      
      return hash === signature;
    } catch (error) {
      console.error('Error verifying signature:', error);
      return false;
    }
  }

  /**
   * Handle array of webhook events from LINE
   * @param {Array} events - Array of webhook events
   */
  async handleEvents(events) {
    if (!Array.isArray(events)) {
      console.error('Invalid events format: expected array');
      return;
    }

    for (const event of events) {
      try {
        await this.processEvent(event);
      } catch (error) {
        console.error('Error processing event:', error);
        // Continue processing other events even if one fails
      }
    }
  }

  /**
   * Process a single webhook event
   * @param {Object} event - Webhook event object
   */
  async processEvent(event) {
    const { type, source } = event;

    if (!source || !source.userId) {
      console.error('Event missing source or userId:', event);
      return;
    }

    switch (type) {
      case 'follow':
        await this.handleFollowEvent(event);
        break;
      case 'unfollow':
        await this.handleUnfollowEvent(event);
        break;
      default:
        console.log(`Unhandled event type: ${type}`);
    }
  }

  /**
   * Handle follow event - user adds the Official Account
   * Generates registration code, stores pending registration, sends welcome message
   * @param {Object} event - Follow event object
   */
  async handleFollowEvent(event) {
    const userId = event.source.userId;
    
    try {
      console.log(`Processing follow event for user: ${userId}`);
      
      // Generate unique registration code
      const registrationCode = this.registrationService.generateRegistrationCode();
      
      // Create pending registration with expiry
      await this.registrationService.createPendingRegistration(userId, registrationCode);
      
      // Register user immediately (they're following the OA)
      await this.registrationService.registerUser(userId);
      
      // Send welcome message with registration code
      await this.lineMessagingClient.sendWelcomeMessage(userId, registrationCode);
      
      console.log(`Successfully processed follow event for user: ${userId}, code: ${registrationCode}`);
    } catch (error) {
      console.error(`Error handling follow event for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Handle unfollow event - user removes the Official Account
   * Unregisters user from the system
   * @param {Object} event - Unfollow event object
   */
  async handleUnfollowEvent(event) {
    const userId = event.source.userId;
    
    try {
      console.log(`Processing unfollow event for user: ${userId}`);
      
      // Unregister user
      await this.registrationService.unregisterUser(userId);
      
      console.log(`Successfully processed unfollow event for user: ${userId}`);
    } catch (error) {
      console.error(`Error handling unfollow event for user ${userId}:`, error);
      throw error;
    }
  }
}

module.exports = WebhookHandler;
