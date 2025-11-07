const express = require('express');
const path = require('path');
const StorageService = require('./storage');
const ScraperService = require('./scraper');
const MonitorService = require('./monitor');
const NotificationService = require('./notification');

/**
 * Express Web Server with REST API endpoints
 * Provides API for managing monitored products and configuration
 */
class WebServer {
  constructor(config = {}) {
    this.app = express();
    this.port = config.port || 3000;
    this.config = {
      checkInterval: config.checkInterval || 60,
      maxProducts: config.maxProducts || 5,
      dataFile: config.dataFile || './data/products.json'
    };

    // Initialize services
    this.storageService = new StorageService(this.config.dataFile);
    this.scraperService = new ScraperService();
    this.notificationService = new NotificationService();
    
    // Store webhook handler if provided
    this.webhookHandler = config.webhookHandler || null;
    
    // Store registration service if provided
    this.registrationService = config.registrationService || null;
    
    // Store LINE Messaging client if provided
    this.lineMessagingClient = config.lineMessagingClient || null;
    
    // Initialize monitor service with LINE Messaging support
    this.monitorService = new MonitorService(
      this.storageService, 
      this.scraperService,
      this.lineMessagingClient,
      this.registrationService
    );
    
    // Session-to-userId mapping for LINE registration
    this.sessionUserMap = new Map();

    // Track SSE clients
    this.sseClients = [];

    // Setup middleware and routes
    this.setupMiddleware();
    this.setupRoutes();
    this.setupMonitorEventListeners();
    
    // Load notification configuration on startup
    this.loadNotificationConfig();
  }

  /**
   * Setup Express middleware
   */
  setupMiddleware() {
    // Serve static files from public directory
    this.app.use(express.static(path.join(__dirname, '../public')));
    
    // Special handling for webhook endpoint - need raw body for signature verification
    this.app.use('/webhook/line', express.json({
      verify: (req, res, buf) => {
        req.rawBody = buf.toString('utf8');
      }
    }));
    
    // Parse JSON request bodies for other routes
    this.app.use(express.json());
  }

  /**
   * Setup API routes
   */
  setupRoutes() {
    // POST /webhook/line - LINE webhook endpoint
    this.app.post('/webhook/line', async (req, res) => {
      try {
        // Check if webhook handler is configured
        if (!this.webhookHandler) {
          console.error('[Webhook] WebhookHandler not configured');
          return res.status(503).json({
            success: false,
            error: 'Webhook handler not configured'
          });
        }

        // Extract signature from header
        const signature = req.headers['x-line-signature'];
        if (!signature) {
          console.error('[Webhook] Missing x-line-signature header');
          return res.status(401).json({
            success: false,
            error: 'Missing signature'
          });
        }

        // Get raw body for signature verification
        const rawBody = req.rawBody || JSON.stringify(req.body);

        // Verify signature
        const isValid = this.webhookHandler.verifySignature(rawBody, signature);
        if (!isValid) {
          console.error('[Webhook] Invalid signature');
          return res.status(401).json({
            success: false,
            error: 'Invalid signature'
          });
        }

        // Extract events from request body
        const { events } = req.body;
        if (!events || !Array.isArray(events)) {
          console.error('[Webhook] Invalid request body: missing events array');
          return res.status(400).json({
            success: false,
            error: 'Invalid request body'
          });
        }

        // Process events asynchronously
        setImmediate(async () => {
          try {
            await this.webhookHandler.handleEvents(events);
          } catch (error) {
            console.error('[Webhook] Error processing events:', error);
          }
        });

        // Return 200 OK immediately to LINE platform
        res.status(200).json({ success: true });
        
        console.log(`[Webhook] Processed ${events.length} event(s)`);
      } catch (error) {
        console.error('[Webhook] Error handling webhook request:', error);
        
        // Still return 200 to LINE to avoid retries for application errors
        res.status(200).json({ success: true });
      }
    });

    // POST /api/line/register - Validate and link registration code
    this.app.post('/api/line/register', async (req, res) => {
      try {
        // Check if registration service is configured
        if (!this.registrationService) {
          return res.status(503).json({
            success: false,
            error: 'Registration service not configured'
          });
        }

        const { code } = req.body;

        // Validate request body
        if (!code) {
          return res.status(400).json({
            success: false,
            error: 'Registration code is required'
          });
        }

        // Validate code format (6 alphanumeric characters)
        if (typeof code !== 'string' || !/^[A-Z0-9]{6}$/.test(code)) {
          return res.status(400).json({
            success: false,
            error: 'Invalid code format. Code must be 6 alphanumeric characters.'
          });
        }

        // Validate and link the code
        const userId = await this.registrationService.linkUserWithCode(code);

        if (!userId) {
          return res.status(400).json({
            success: false,
            error: 'Invalid or expired registration code'
          });
        }

        // Register the user
        await this.registrationService.registerUser(userId);

        // Generate a session ID (using timestamp + random string)
        const sessionId = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;

        // Store session-to-userId mapping
        this.sessionUserMap.set(sessionId, userId);

        res.json({
          success: true,
          message: 'Registration successful',
          sessionId
        });

        console.log(`[Registration] User ${userId} registered with session ${sessionId}`);
      } catch (error) {
        console.error('[Registration] Error during registration:', error);
        res.status(500).json({
          success: false,
          error: 'Failed to register',
          message: error.message
        });
      }
    });

    // GET /api/line/status - Check registration status
    this.app.get('/api/line/status', async (req, res) => {
      try {
        // Check if registration service is configured
        if (!this.registrationService) {
          return res.status(503).json({
            success: false,
            error: 'Registration service not configured'
          });
        }

        // Get sessionId from query parameter or header
        const sessionId = req.query.sessionId || req.headers['x-session-id'];

        if (!sessionId) {
          return res.json({
            success: true,
            registered: false
          });
        }

        // Check if session exists in mapping
        const userId = this.sessionUserMap.get(sessionId);

        if (!userId) {
          return res.json({
            success: true,
            registered: false
          });
        }

        // Verify user is still registered
        const isRegistered = await this.registrationService.isUserRegistered(userId);

        if (!isRegistered) {
          // Clean up stale session
          this.sessionUserMap.delete(sessionId);
          return res.json({
            success: true,
            registered: false
          });
        }

        res.json({
          success: true,
          registered: true,
          userId
        });
      } catch (error) {
        console.error('[Registration] Error checking status:', error);
        res.status(500).json({
          success: false,
          error: 'Failed to check registration status',
          message: error.message
        });
      }
    });

    // DELETE /api/line/unregister - Unregister user
    this.app.delete('/api/line/unregister', async (req, res) => {
      try {
        // Check if registration service is configured
        if (!this.registrationService) {
          return res.status(503).json({
            success: false,
            error: 'Registration service not configured'
          });
        }

        // Get sessionId from query parameter or header
        const sessionId = req.query.sessionId || req.headers['x-session-id'];

        if (!sessionId) {
          return res.status(400).json({
            success: false,
            error: 'Session ID is required'
          });
        }

        // Get userId from session mapping
        const userId = this.sessionUserMap.get(sessionId);

        if (!userId) {
          return res.status(404).json({
            success: false,
            error: 'Session not found or already unregistered'
          });
        }

        // Unregister the user
        await this.registrationService.unregisterUser(userId);

        // Remove session mapping
        this.sessionUserMap.delete(sessionId);

        res.json({
          success: true,
          message: 'Unregistered successfully'
        });

        console.log(`[Registration] User ${userId} unregistered, session ${sessionId} removed`);
      } catch (error) {
        console.error('[Registration] Error during unregistration:', error);
        res.status(500).json({
          success: false,
          error: 'Failed to unregister',
          message: error.message
        });
      }
    });

    // GET /api/products - Get all monitored products
    this.app.get('/api/products', async (req, res) => {
      try {
        const products = await this.storageService.loadProducts();
        res.json({ success: true, products });
      } catch (error) {
        res.status(500).json({ 
          success: false, 
          error: 'Failed to load products',
          message: error.message 
        });
      }
    });

    // POST /api/products - Add a new product
    this.app.post('/api/products', async (req, res) => {
      try {
        const { url } = req.body;

        // Validate request body
        if (!url) {
          return res.status(400).json({ 
            success: false, 
            error: 'URL is required' 
          });
        }

        // Validate URL format and domain
        if (!this.scraperService.validateUrl(url)) {
          return res.status(400).json({ 
            success: false, 
            error: 'Invalid URL: must be from toylaxy.com domain' 
          });
        }

        // Check if we've reached the product limit
        const products = await this.storageService.loadProducts();
        if (products.length >= this.config.maxProducts) {
          return res.status(400).json({ 
            success: false, 
            error: `Cannot add more than ${this.config.maxProducts} products` 
          });
        }

        // Check for duplicate URL
        if (products.some(p => p.url === url)) {
          return res.status(400).json({ 
            success: false, 
            error: 'Product with this URL already exists' 
          });
        }

        // Fetch initial product information
        const result = await this.scraperService.checkAvailability(url);
        
        const newProduct = {
          url,
          productName: result.productName || 'Unknown Product',
          status: result.error ? 'unknown' : (result.available ? 'available' : 'sold-out'),
          lastChecked: new Date().toISOString(),
          addedAt: new Date().toISOString()
        };

        await this.storageService.addProduct(newProduct);

        res.status(201).json({ 
          success: true, 
          product: newProduct,
          message: 'Product added successfully' 
        });
      } catch (error) {
        res.status(500).json({ 
          success: false, 
          error: 'Failed to add product',
          message: error.message 
        });
      }
    });

    // DELETE /api/products/:url - Remove a product
    this.app.delete('/api/products/:url', async (req, res) => {
      try {
        const url = decodeURIComponent(req.params.url);

        if (!url) {
          return res.status(400).json({ 
            success: false, 
            error: 'URL parameter is required' 
          });
        }

        await this.storageService.removeProduct(url);

        res.json({ 
          success: true, 
          message: 'Product removed successfully' 
        });
      } catch (error) {
        if (error.message === 'Product not found') {
          return res.status(404).json({ 
            success: false, 
            error: 'Product not found' 
          });
        }

        res.status(500).json({ 
          success: false, 
          error: 'Failed to remove product',
          message: error.message 
        });
      }
    });

    // POST /api/check - Trigger manual check
    this.app.post('/api/check', async (req, res) => {
      try {
        // Trigger check asynchronously
        setImmediate(() => {
          this.monitorService.checkAll();
        });

        res.json({ 
          success: true, 
          message: 'Manual check triggered' 
        });
      } catch (error) {
        res.status(500).json({ 
          success: false, 
          error: 'Failed to trigger check',
          message: error.message 
        });
      }
    });

    // GET /api/config - Get current configuration
    this.app.get('/api/config', (req, res) => {
      try {
        const status = this.monitorService.getStatus();
        
        res.json({ 
          success: true, 
          config: {
            checkInterval: this.config.checkInterval,
            maxProducts: this.config.maxProducts,
            isMonitoring: status.isRunning
          }
        });
      } catch (error) {
        res.status(500).json({ 
          success: false, 
          error: 'Failed to get configuration',
          message: error.message 
        });
      }
    });

    // PUT /api/config - Update configuration
    this.app.put('/api/config', async (req, res) => {
      try {
        const { checkInterval } = req.body;

        // Validate checkInterval
        if (checkInterval === undefined) {
          return res.status(400).json({ 
            success: false, 
            error: 'checkInterval is required' 
          });
        }

        if (typeof checkInterval !== 'number') {
          return res.status(400).json({ 
            success: false, 
            error: 'checkInterval must be a number' 
          });
        }

        if (checkInterval < 30 || checkInterval > 300) {
          return res.status(400).json({ 
            success: false, 
            error: 'checkInterval must be between 30 and 300 seconds' 
          });
        }

        // Update configuration
        this.config.checkInterval = checkInterval;

        // Restart monitor with new interval if it's running
        const status = this.monitorService.getStatus();
        if (status.isRunning) {
          this.monitorService.stop();
          this.monitorService.start(checkInterval);
        }

        res.json({ 
          success: true, 
          config: {
            checkInterval: this.config.checkInterval,
            maxProducts: this.config.maxProducts,
            isMonitoring: this.monitorService.getStatus().isRunning
          },
          message: 'Configuration updated successfully' 
        });
      } catch (error) {
        res.status(500).json({ 
          success: false, 
          error: 'Failed to update configuration',
          message: error.message 
        });
      }
    });

    // GET /api/notifications/config - Get notification configuration
    this.app.get('/api/notifications/config', async (req, res) => {
      try {
        const config = await this.storageService.loadConfig();
        const lineMessagingConfig = config?.lineMessaging || { 
          channelAccessToken: '', 
          channelSecret: '', 
          enabled: false 
        };
        
        // Mask the credentials - show only last 6 characters
        let maskedToken = '';
        if (lineMessagingConfig.channelAccessToken && lineMessagingConfig.channelAccessToken.length > 6) {
          maskedToken = '****' + lineMessagingConfig.channelAccessToken.slice(-6);
        } else if (lineMessagingConfig.channelAccessToken) {
          maskedToken = '****';
        }
        
        let maskedSecret = '';
        if (lineMessagingConfig.channelSecret && lineMessagingConfig.channelSecret.length > 6) {
          maskedSecret = '****' + lineMessagingConfig.channelSecret.slice(-6);
        } else if (lineMessagingConfig.channelSecret) {
          maskedSecret = '****';
        }
        
        res.json({
          success: true,
          config: {
            enabled: lineMessagingConfig.enabled,
            channelAccessToken: maskedToken,
            channelSecret: maskedSecret,
            isConfigured: lineMessagingConfig.channelAccessToken.length > 0 && 
                          lineMessagingConfig.channelSecret.length > 0
          }
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          error: 'Failed to load notification configuration',
          message: error.message
        });
      }
    });

    // PUT /api/notifications/config - Update notification configuration
    this.app.put('/api/notifications/config', async (req, res) => {
      try {
        const { enabled, channelAccessToken, channelSecret } = req.body;

        // Validate enabled flag
        if (enabled !== undefined && typeof enabled !== 'boolean') {
          return res.status(400).json({
            success: false,
            error: 'enabled must be a boolean value'
          });
        }

        // Validate channelAccessToken if provided
        if (channelAccessToken !== undefined) {
          if (typeof channelAccessToken !== 'string') {
            return res.status(400).json({
              success: false,
              error: 'channelAccessToken must be a string'
            });
          }

          // Validate token format if not empty
          if (channelAccessToken.trim().length > 0 && channelAccessToken.trim().length < 20) {
            return res.status(400).json({
              success: false,
              error: 'Invalid channelAccessToken format. Channel access tokens must be at least 20 characters.'
            });
          }
        }

        // Validate channelSecret if provided
        if (channelSecret !== undefined) {
          if (typeof channelSecret !== 'string') {
            return res.status(400).json({
              success: false,
              error: 'channelSecret must be a string'
            });
          }

          // Validate secret format if not empty
          if (channelSecret.trim().length > 0 && channelSecret.trim().length < 20) {
            return res.status(400).json({
              success: false,
              error: 'Invalid channelSecret format. Channel secrets must be at least 20 characters.'
            });
          }
        }

        // Load current config
        const config = await this.storageService.loadConfig();
        
        // Ensure lineMessaging structure exists
        if (!config.lineMessaging) {
          config.lineMessaging = { 
            channelAccessToken: '', 
            channelSecret: '', 
            enabled: false 
          };
        }

        // Update config with provided values
        if (enabled !== undefined) {
          config.lineMessaging.enabled = enabled;
        }
        if (channelAccessToken !== undefined) {
          config.lineMessaging.channelAccessToken = channelAccessToken.trim();
        }
        if (channelSecret !== undefined) {
          config.lineMessaging.channelSecret = channelSecret.trim();
        }

        // Validate that both credentials are provided if enabling
        if (config.lineMessaging.enabled) {
          if (!config.lineMessaging.channelAccessToken || !config.lineMessaging.channelSecret) {
            return res.status(400).json({
              success: false,
              error: 'Both channelAccessToken and channelSecret are required to enable LINE Messaging API'
            });
          }
        }

        // Save updated config
        await this.storageService.saveConfig(config);

        // Mask credentials for response
        let maskedToken = '';
        if (config.lineMessaging.channelAccessToken && config.lineMessaging.channelAccessToken.length > 6) {
          maskedToken = '****' + config.lineMessaging.channelAccessToken.slice(-6);
        } else if (config.lineMessaging.channelAccessToken) {
          maskedToken = '****';
        }

        let maskedSecret = '';
        if (config.lineMessaging.channelSecret && config.lineMessaging.channelSecret.length > 6) {
          maskedSecret = '****' + config.lineMessaging.channelSecret.slice(-6);
        } else if (config.lineMessaging.channelSecret) {
          maskedSecret = '****';
        }

        res.json({
          success: true,
          config: {
            enabled: config.lineMessaging.enabled,
            channelAccessToken: maskedToken,
            channelSecret: maskedSecret,
            isConfigured: config.lineMessaging.channelAccessToken.length > 0 && 
                          config.lineMessaging.channelSecret.length > 0
          },
          message: 'Notification configuration updated successfully'
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          error: 'Failed to update notification configuration',
          message: error.message
        });
      }
    });

    // POST /api/notifications/test - Send test notification
    this.app.post('/api/notifications/test', async (req, res) => {
      try {
        // Check if LINE Messaging client is configured
        if (!this.lineMessagingClient) {
          return res.status(503).json({
            success: false,
            error: 'LINE Messaging API not configured'
          });
        }

        // Check if registration service is configured
        if (!this.registrationService) {
          return res.status(503).json({
            success: false,
            error: 'Registration service not configured'
          });
        }

        // Get sessionId from query parameter or header
        const sessionId = req.query.sessionId || req.headers['x-session-id'];

        if (!sessionId) {
          return res.status(400).json({
            success: false,
            error: 'Session ID is required. Please register first.'
          });
        }

        // Get userId from session mapping
        const userId = this.sessionUserMap.get(sessionId);

        if (!userId) {
          return res.status(400).json({
            success: false,
            error: 'User not registered. Please complete registration first.'
          });
        }

        // Verify user is still registered
        const isRegistered = await this.registrationService.isUserRegistered(userId);

        if (!isRegistered) {
          // Clean up stale session
          this.sessionUserMap.delete(sessionId);
          return res.status(400).json({
            success: false,
            error: 'User registration expired. Please register again.'
          });
        }

        // Send test notification via LINE Messaging API
        await this.lineMessagingClient.sendTestNotification(userId);

        res.json({
          success: true,
          message: 'Test notification sent successfully! Check your LINE app.'
        });

        console.log(`[Test Notification] Sent to user ${userId}`);
      } catch (error) {
        console.error('[Test Notification] Error sending test notification:', error);
        res.status(500).json({
          success: false,
          error: 'Failed to send test notification',
          message: error.message
        });
      }
    });

    // GET /api/events - Server-Sent Events endpoint for real-time updates
    this.app.get('/api/events', (req, res) => {
      // Set SSE headers
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no'); // Disable buffering for nginx

      // Send initial connection message
      res.write('data: {"type":"connected","message":"SSE connection established"}\n\n');

      // Add client to the list
      const clientId = Date.now();
      const client = { id: clientId, res };
      this.sseClients.push(client);

      console.log(`SSE client connected: ${clientId} (total: ${this.sseClients.length})`);

      // Handle client disconnect
      req.on('close', () => {
        console.log(`SSE client disconnected: ${clientId}`);
        this.sseClients = this.sseClients.filter(c => c.id !== clientId);
        console.log(`Remaining SSE clients: ${this.sseClients.length}`);
      });
    });

    // Health check endpoint
    this.app.get('/api/health', (req, res) => {
      res.json({ 
        success: true, 
        status: 'healthy',
        timestamp: new Date().toISOString()
      });
    });
  }

  /**
   * Setup event listeners for MonitorService events
   * Broadcasts events to all connected SSE clients
   */
  setupMonitorEventListeners() {
    // Listen for status change events
    this.monitorService.on('statusChange', (data) => {
      console.log('Broadcasting statusChange event to SSE clients');
      this.broadcastToClients({
        type: 'statusChange',
        data: {
          url: data.url,
          productName: data.productName,
          oldStatus: data.oldStatus,
          newStatus: data.newStatus,
          timestamp: data.timestamp
        }
      });
      
      // Send LINE notification when product becomes available (sold-out → available)
      if (data.oldStatus === 'sold-out' && data.newStatus === 'available') {
        // Send notification asynchronously without blocking the monitoring cycle
        setImmediate(async () => {
          try {
            await this.notificationService.sendProductAvailableNotification({
              productName: data.productName,
              url: data.url,
              timestamp: data.timestamp
            });
          } catch (error) {
            console.error('[WebServer] Error sending notification:', error.message);
          }
        });
      }
    });

    // Listen for check complete events
    this.monitorService.on('checkComplete', (data) => {
      console.log('Broadcasting checkComplete event to SSE clients');
      this.broadcastToClients({
        type: 'checkComplete',
        data: {
          timestamp: data.timestamp,
          productsChecked: data.productsChecked,
          successCount: data.successCount,
          errorCount: data.errorCount
        }
      });
    });

    // Listen for error events
    this.monitorService.on('error', (data) => {
      console.log('Broadcasting error event to SSE clients');
      this.broadcastToClients({
        type: 'error',
        data: {
          url: data.url,
          error: data.error,
          timestamp: data.timestamp
        }
      });
    });
  }

  /**
   * Broadcast an event to all connected SSE clients
   * @param {object} event - Event object to broadcast
   */
  broadcastToClients(event) {
    const eventData = JSON.stringify(event);
    
    // Send to all connected clients
    this.sseClients.forEach((client) => {
      try {
        client.res.write(`data: ${eventData}\n\n`);
      } catch (error) {
        console.error(`Error sending to SSE client ${client.id}:`, error.message);
      }
    });

    console.log(`Broadcasted ${event.type} to ${this.sseClients.length} clients`);
  }

  /**
   * Start the Express server
   */
  start() {
    return new Promise((resolve) => {
      this.server = this.app.listen(this.port, () => {
        console.log(`Server running on http://localhost:${this.port}`);
        resolve();
      });
    });
  }

  /**
   * Stop the Express server
   */
  stop() {
    return new Promise((resolve) => {
      // Close all SSE connections
      this.sseClients.forEach((client) => {
        try {
          client.res.end();
        } catch (error) {
          console.error(`Error closing SSE client ${client.id}:`, error.message);
        }
      });
      this.sseClients = [];

      if (this.server) {
        this.server.close(() => {
          console.log('Server stopped');
          resolve();
        });
      } else {
        resolve();
      }
    });
  }

  /**
   * Get the monitor service instance
   */
  getMonitorService() {
    return this.monitorService;
  }

  /**
   * Get the storage service instance
   */
  getStorageService() {
    return this.storageService;
  }

  /**
   * Load notification configuration from storage on startup
   */
  async loadNotificationConfig() {
    try {
      const config = await this.storageService.loadConfig();
      
      if (config && config.notifications && config.notifications.line) {
        const lineConfig = config.notifications.line;
        this.notificationService.updateConfig({
          enabled: lineConfig.enabled || false,
          lineNotifyToken: lineConfig.token || ''
        });
        
        console.log(`[WebServer] Notification config loaded: enabled=${lineConfig.enabled}`);
      } else {
        console.log('[WebServer] No notification config found, using defaults');
      }
    } catch (error) {
      console.error('[WebServer] Error loading notification config:', error.message);
    }
  }
}

module.exports = WebServer;
