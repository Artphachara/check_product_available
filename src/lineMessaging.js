const https = require('https');

/**
 * LINE Messaging API Client
 * Handles sending push messages to LINE users via the Messaging API
 */
class LineMessagingClient {
  constructor(channelAccessToken) {
    this.channelAccessToken = channelAccessToken;
    this.apiUrl = 'api.line.me';
    this.pushPath = '/v2/bot/message/push';
  }

  /**
   * Send a push message to a specific LINE user
   * @param {string} userId - LINE User ID
   * @param {Array} messages - Array of message objects (max 5)
   * @returns {Promise<Object>} Response from LINE API
   */
  async sendPushMessage(userId, messages) {
    if (!this.channelAccessToken) {
      throw new Error('Channel Access Token is not configured');
    }

    if (!userId) {
      throw new Error('User ID is required');
    }

    if (!Array.isArray(messages) || messages.length === 0) {
      throw new Error('Messages must be a non-empty array');
    }

    const payload = JSON.stringify({
      to: userId,
      messages: messages
    });

    const options = {
      hostname: this.apiUrl,
      path: this.pushPath,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.channelAccessToken}`,
        'Content-Length': Buffer.byteLength(payload)
      }
    };

    return new Promise((resolve, reject) => {
      const req = https.request(options, (res) => {
        let data = '';

        res.on('data', (chunk) => {
          data += chunk;
        });

        res.on('end', () => {
          if (res.statusCode === 200) {
            resolve({ success: true, statusCode: res.statusCode });
          } else {
            const error = new Error(`LINE API error: ${res.statusCode}`);
            error.statusCode = res.statusCode;
            error.response = data;
            reject(error);
          }
        });
      });

      req.on('error', (error) => {
        const err = new Error(`Failed to send LINE message: ${error.message}`);
        err.originalError = error;
        reject(err);
      });

      req.write(payload);
      req.end();
    });
  }

  /**
   * Send product availability notification to a user
   * @param {string} userId - LINE User ID
   * @param {Object} product - Product object with name and url
   * @returns {Promise<Object>} Response from LINE API
   */
  async sendProductAvailableNotification(userId, product) {
    const timestamp = new Date().toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });

    const message = `🎉 Product Available!\n\n${product.name}\n\n🔗 Buy now: ${product.url}\n\n⏰ Detected at: ${timestamp}`;

    const messages = [
      {
        type: 'text',
        text: message
      }
    ];

    try {
      return await this.sendPushMessage(userId, messages);
    } catch (error) {
      console.error(`Failed to send product notification to user ${userId}:`, error.message);
      throw error;
    }
  }

  /**
   * Send welcome message with registration code to a new follower
   * @param {string} userId - LINE User ID
   * @param {string} registrationCode - 6-character registration code
   * @returns {Promise<Object>} Response from LINE API
   */
  async sendWelcomeMessage(userId, registrationCode) {
    const message = `Welcome to Product Availability Monitor! 🎉\n\nTo link your LINE account, enter this code in the web app:\n\n${registrationCode}\n\nThis code expires in 10 minutes.\n\nVisit: http://localhost:3000`;

    const messages = [
      {
        type: 'text',
        text: message
      }
    ];

    try {
      return await this.sendPushMessage(userId, messages);
    } catch (error) {
      console.error(`Failed to send welcome message to user ${userId}:`, error.message);
      throw error;
    }
  }

  /**
   * Send test notification to verify setup
   * @param {string} userId - LINE User ID
   * @returns {Promise<Object>} Response from LINE API
   */
  async sendTestNotification(userId) {
    const message = `✅ Test Notification\n\nYour LINE notifications are working correctly!\n\nYou'll receive messages here when monitored products become available.`;

    const messages = [
      {
        type: 'text',
        text: message
      }
    ];

    try {
      return await this.sendPushMessage(userId, messages);
    } catch (error) {
      console.error(`Failed to send test notification to user ${userId}:`, error.message);
      throw error;
    }
  }
}

module.exports = LineMessagingClient;
