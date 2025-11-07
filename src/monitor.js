const EventEmitter = require('events');
const cron = require('node-cron');

/**
 * MonitorService orchestrates periodic availability checks
 * and emits events when status changes are detected
 */
class MonitorService extends EventEmitter {
  constructor(storageService, scraperService, lineMessagingClient = null, registrationService = null) {
    super();
    this.storageService = storageService;
    this.scraperService = scraperService;
    this.lineMessagingClient = lineMessagingClient;
    this.registrationService = registrationService;
    this.cronJob = null;
    this.isRunning = false;
    this.checkInterval = 60; // Default 60 seconds
  }

  /**
   * Start monitoring with the specified interval
   * @param {number} intervalSeconds - Check interval in seconds (30-300)
   */
  start(intervalSeconds = 60) {
    if (this.isRunning) {
      console.log('Monitor is already running');
      return;
    }

    // Validate interval range
    if (intervalSeconds < 30 || intervalSeconds > 300) {
      throw new Error('Check interval must be between 30 and 300 seconds');
    }

    this.checkInterval = intervalSeconds;

    // Create cron expression for the specified interval
    const cronExpression = `*/${intervalSeconds} * * * * *`;

    // Schedule periodic checks
    this.cronJob = cron.schedule(cronExpression, async () => {
      await this.checkAll();
    });

    this.isRunning = true;
    console.log(`Monitor started with ${intervalSeconds} second interval`);

    // Perform initial check immediately
    this.checkAll();
  }

  /**
   * Stop the monitoring service
   */
  stop() {
    if (!this.isRunning) {
      console.log('Monitor is not running');
      return;
    }

    if (this.cronJob) {
      this.cronJob.stop();
      this.cronJob = null;
    }

    this.isRunning = false;
    console.log('Monitor stopped');
  }

  /**
   * Manually trigger a check for all monitored products
   */
  async checkAll() {
    try {
      console.log('Starting availability check cycle...');
      
      // Load all monitored products
      const products = await this.storageService.loadProducts();

      if (products.length === 0) {
        console.log('No products to monitor');
        this.emit('checkComplete', {
          timestamp: new Date().toISOString(),
          productsChecked: 0
        });
        return;
      }

      let successCount = 0;
      let errorCount = 0;

      // Check each product
      for (const product of products) {
        try {
          console.log(`Checking product: ${product.url}`);
          
          // Get current availability status
          const result = await this.scraperService.checkAvailability(product.url);
          
          if (result.error) {
            // Log error but continue with other products
            console.error(`Error checking ${product.url}: ${result.error}`);
            errorCount++;
            continue;
          }

          const oldStatus = product.status;
          const newStatus = result.available ? 'available' : 'sold-out';
          const timestamp = new Date().toISOString();

          // Update product name if we got a better one
          if (result.productName && result.productName !== 'Unknown Product') {
            product.productName = result.productName;
          }

          // Update status in storage
          await this.storageService.updateStatus(product.url, newStatus, timestamp);

          // Detect status change and emit event
          if (oldStatus !== newStatus) {
            console.log(`Status change detected for ${product.productName}: ${oldStatus} -> ${newStatus}`);
            
            // Emit statusChange event for any status change
            this.emit('statusChange', {
              url: product.url,
              productName: product.productName || result.productName,
              oldStatus,
              newStatus,
              timestamp
            });

            // Send LINE notifications when product becomes available from sold-out
            if (oldStatus === 'sold-out' && newStatus === 'available') {
              console.log(`🎉 Product now available: ${product.productName}`);
              
              // Send LINE notifications to all registered users
              if (this.lineMessagingClient && this.registrationService) {
                setImmediate(async () => {
                  try {
                    await this.sendLineNotifications({
                      name: product.productName || result.productName,
                      url: product.url
                    });
                  } catch (error) {
                    console.error('[Monitor] Error sending LINE notifications:', error.message);
                  }
                });
              }
            }
          }

          successCount++;

        } catch (error) {
          console.error(`Failed to check product ${product.url}:`, error.message);
          errorCount++;
          
          // Emit error event for this specific product
          this.emit('error', {
            url: product.url,
            error: error.message,
            timestamp: new Date().toISOString()
          });
        }
      }

      console.log(`Check cycle complete: ${successCount} successful, ${errorCount} errors`);

      // Emit checkComplete event after all products are checked
      this.emit('checkComplete', {
        timestamp: new Date().toISOString(),
        productsChecked: products.length,
        successCount,
        errorCount
      });

    } catch (error) {
      console.error('Error during check cycle:', error.message);
      
      // Emit error event for the entire check cycle
      this.emit('error', {
        error: error.message,
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Send LINE notifications to all registered users
   * @param {object} product - Product object with name and url
   */
  async sendLineNotifications(product) {
    try {
      // Get all registered users
      const registeredUsers = await this.registrationService.getRegisteredUsers();
      
      if (registeredUsers.length === 0) {
        console.log('[Monitor] No registered users to notify');
        return;
      }
      
      console.log(`[Monitor] Sending LINE notifications to ${registeredUsers.length} user(s)`);
      
      // Send notification to each registered user
      let successCount = 0;
      let failureCount = 0;
      
      for (const userId of registeredUsers) {
        try {
          await this.lineMessagingClient.sendProductAvailableNotification(userId, product);
          successCount++;
          console.log(`[Monitor] Notification sent to user ${userId}`);
        } catch (error) {
          failureCount++;
          console.error(`[Monitor] Failed to send notification to user ${userId}:`, error.message);
          // Continue with other users even if one fails
        }
      }
      
      console.log(`[Monitor] LINE notifications complete: ${successCount} successful, ${failureCount} failed`);
    } catch (error) {
      console.error('[Monitor] Error in sendLineNotifications:', error.message);
      // Don't throw - we don't want to stop monitoring if notifications fail
    }
  }

  /**
   * Get the current monitoring status
   * @returns {object} - Status information
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      checkInterval: this.checkInterval
    };
  }
}

module.exports = MonitorService;
