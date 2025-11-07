const axios = require('axios');
const querystring = require('querystring');

/**
 * NotificationService handles sending notifications via LINE Notify API
 */
class NotificationService {
  constructor(config = {}) {
    this.config = {
      enabled: config.enabled || false,
      lineNotifyToken: config.lineNotifyToken || ''
    };
    this.lineApiUrl = 'https://notify-api.line.me/api/notify';
    this.timeout = 10000; // 10 second timeout
  }

  /**
   * Check if notifications are enabled and properly configured
   * @returns {boolean}
   */
  isEnabled() {
    return this.config.enabled && this.config.lineNotifyToken.length > 0;
  }

  /**
   * Update notification configuration
   * @param {Object} config - Configuration object with enabled and lineNotifyToken
   */
  updateConfig(config) {
    if (config.hasOwnProperty('enabled')) {
      this.config.enabled = config.enabled;
    }
    if (config.hasOwnProperty('lineNotifyToken')) {
      this.config.lineNotifyToken = config.lineNotifyToken;
    }
  }

  /**
   * Validate LINE Notify token format
   * @param {string} token - LINE Notify access token
   * @returns {boolean}
   */
  validateToken(token) {
    // LINE Notify tokens are typically alphanumeric strings
    // Basic validation: non-empty string with reasonable length
    if (!token || typeof token !== 'string') {
      return false;
    }
    
    const trimmedToken = token.trim();
    // LINE tokens are typically 40+ characters
    return trimmedToken.length >= 20 && /^[A-Za-z0-9]+$/.test(trimmedToken);
  }

  /**
   * Send a notification via LINE Notify API
   * @param {string} message - Message to send
   * @returns {Promise<Object>} Response from LINE API
   * @private
   */
  async _sendLineNotification(message) {
    if (!this.config.lineNotifyToken) {
      throw new Error('LINE Notify token not configured');
    }

    try {
      const response = await axios.post(
        this.lineApiUrl,
        querystring.stringify({ message }),
        {
          headers: {
            'Authorization': `Bearer ${this.config.lineNotifyToken}`,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          timeout: this.timeout
        }
      );

      return {
        success: true,
        status: response.status,
        data: response.data
      };
    } catch (error) {
      return this._handleLineApiError(error);
    }
  }

  /**
   * Handle LINE API errors with appropriate error messages
   * @param {Error} error - Error from axios
   * @returns {Object} Error response object
   * @private
   */
  _handleLineApiError(error) {
    if (error.response) {
      const status = error.response.status;
      
      switch (status) {
        case 401:
          console.error('[NotificationService] LINE API Error: Invalid token (401 Unauthorized)');
          return {
            success: false,
            error: 'Invalid LINE Notify token',
            status: 401
          };
        
        case 429:
          console.warn('[NotificationService] LINE API Warning: Rate limit exceeded (429 Too Many Requests)');
          return {
            success: false,
            error: 'Rate limit exceeded. Please try again later.',
            status: 429
          };
        
        case 500:
        case 502:
        case 503:
          console.error(`[NotificationService] LINE API Error: Server error (${status})`);
          return {
            success: false,
            error: 'LINE service temporarily unavailable',
            status: status
          };
        
        default:
          console.error(`[NotificationService] LINE API Error: ${status} - ${error.message}`);
          return {
            success: false,
            error: `LINE API error: ${status}`,
            status: status
          };
      }
    } else if (error.code === 'ECONNABORTED') {
      console.error('[NotificationService] LINE API Error: Request timeout');
      return {
        success: false,
        error: 'Request timeout - LINE API did not respond in time',
        status: 'timeout'
      };
    } else {
      console.error('[NotificationService] Network Error:', error.message);
      return {
        success: false,
        error: `Network error: ${error.message}`,
        status: 'network_error'
      };
    }
  }

  /**
   * Send notification when a product becomes available
   * @param {Object} productData - Product information
   * @param {string} productData.productName - Name of the product
   * @param {string} productData.url - Product URL
   * @param {string} productData.timestamp - ISO 8601 timestamp
   * @returns {Promise<Object>} Result of notification attempt
   */
  async sendProductAvailableNotification(productData) {
    if (!this.isEnabled()) {
      console.log('[NotificationService] Notifications disabled, skipping');
      return {
        success: false,
        error: 'Notifications not enabled or token not configured'
      };
    }

    const { productName, url, timestamp } = productData;
    
    // Format message with emoji and structured information
    const message = `🎉 Product Available!

${productName}

🔗 Buy now: ${url}

⏰ Detected at: ${new Date(timestamp).toLocaleString()}`;

    console.log(`[NotificationService] Sending notification for: ${productName}`);
    
    const result = await this._sendLineNotification(message);
    
    if (result.success) {
      console.log(`[NotificationService] Notification sent successfully for: ${productName}`);
    } else {
      console.error(`[NotificationService] Failed to send notification for: ${productName}`);
    }
    
    return result;
  }

  /**
   * Send a test notification to verify setup
   * @returns {Promise<Object>} Result of test notification
   */
  async sendTestNotification() {
    if (!this.config.lineNotifyToken) {
      return {
        success: false,
        error: 'LINE Notify token not configured'
      };
    }

    const message = `🧪 Test Notification

This is a test message from Product Availability Monitor.

If you received this, your LINE notifications are working correctly! ✅

⏰ Sent at: ${new Date().toLocaleString()}`;

    console.log('[NotificationService] Sending test notification');
    
    const result = await this._sendLineNotification(message);
    
    if (result.success) {
      console.log('[NotificationService] Test notification sent successfully');
    } else {
      console.error('[NotificationService] Test notification failed');
    }
    
    return result;
  }
}

module.exports = NotificationService;
