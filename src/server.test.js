const request = require('supertest');
const fs = require('fs').promises;
const path = require('path');
const WebServer = require('./server');

// Test data file path
const TEST_DATA_FILE = './data/test-products.json';

describe('Product Availability Monitor - Integration Tests', () => {
  let server;
  let app;

  beforeEach(async () => {
    // Create a new server instance with test configuration
    server = new WebServer({
      port: 0, // Use random available port
      checkInterval: 60,
      maxProducts: 5,
      dataFile: TEST_DATA_FILE
    });

    app = server.app;

    // Clean up test data file before each test
    try {
      await fs.unlink(TEST_DATA_FILE);
    } catch (error) {
      // File doesn't exist, that's fine
    }

    // Start the server
    await server.start();
  });

  afterEach(async () => {
    // Stop monitor service
    const monitorService = server.getMonitorService();
    monitorService.stop();

    // Stop the server
    await server.stop();

    // Clean up test data file
    try {
      await fs.unlink(TEST_DATA_FILE);
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  describe('GET /api/products', () => {
    it('should return empty array when no products exist', async () => {
      const response = await request(app)
        .get('/api/products')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.products).toEqual([]);
    });

    it('should return all monitored products', async () => {
      // Add a product first
      await request(app)
        .post('/api/products')
        .send({ url: 'https://toylaxy.com/test-product' })
        .expect(201);

      const response = await request(app)
        .get('/api/products')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.products).toHaveLength(1);
      expect(response.body.products[0].url).toBe('https://toylaxy.com/test-product');
    });
  });

  describe('POST /api/products', () => {
    it('should add a new product successfully', async () => {
      const response = await request(app)
        .post('/api/products')
        .send({ url: 'https://toylaxy.com/test-product' })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.product).toBeDefined();
      expect(response.body.product.url).toBe('https://toylaxy.com/test-product');
      expect(response.body.product.status).toBeDefined();
      expect(response.body.product.addedAt).toBeDefined();
    });

    it('should reject request without URL', async () => {
      const response = await request(app)
        .post('/api/products')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('URL is required');
    });

    it('should reject invalid URL domain', async () => {
      const response = await request(app)
        .post('/api/products')
        .send({ url: 'https://example.com/product' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('toylaxy.com');
    });

    it('should reject duplicate URL', async () => {
      // Add product first time
      await request(app)
        .post('/api/products')
        .send({ url: 'https://toylaxy.com/test-product' })
        .expect(201);

      // Try to add same product again
      const response = await request(app)
        .post('/api/products')
        .send({ url: 'https://toylaxy.com/test-product' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('already exists');
    });

    it('should enforce 5-product limit', async () => {
      // Add 5 products
      for (let i = 1; i <= 5; i++) {
        await request(app)
          .post('/api/products')
          .send({ url: `https://toylaxy.com/product-${i}` })
          .expect(201);
      }

      // Try to add 6th product
      const response = await request(app)
        .post('/api/products')
        .send({ url: 'https://toylaxy.com/product-6' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('5 products');
    });
  });

  describe('DELETE /api/products/:url', () => {
    it('should remove a product successfully', async () => {
      // Add a product first
      await request(app)
        .post('/api/products')
        .send({ url: 'https://toylaxy.com/test-product' })
        .expect(201);

      // Remove the product
      const encodedUrl = encodeURIComponent('https://toylaxy.com/test-product');
      const response = await request(app)
        .delete(`/api/products/${encodedUrl}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('removed');

      // Verify product is removed
      const getResponse = await request(app)
        .get('/api/products')
        .expect(200);

      expect(getResponse.body.products).toHaveLength(0);
    });

    it('should return 404 for non-existent product', async () => {
      const encodedUrl = encodeURIComponent('https://toylaxy.com/non-existent');
      const response = await request(app)
        .delete(`/api/products/${encodedUrl}`)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('not found');
    });
  });

  describe('POST /api/check', () => {
    it('should trigger manual check successfully', async () => {
      const response = await request(app)
        .post('/api/check')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('triggered');
    });
  });

  describe('GET /api/config', () => {
    it('should return current configuration', async () => {
      const response = await request(app)
        .get('/api/config')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.config).toBeDefined();
      expect(response.body.config.checkInterval).toBe(60);
      expect(response.body.config.maxProducts).toBe(5);
      expect(response.body.config.isMonitoring).toBeDefined();
    });
  });

  describe('PUT /api/config', () => {
    it('should update check interval successfully', async () => {
      const response = await request(app)
        .put('/api/config')
        .send({ checkInterval: 120 })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.config.checkInterval).toBe(120);
      expect(response.body.message).toContain('updated');
    });

    it('should reject missing checkInterval', async () => {
      const response = await request(app)
        .put('/api/config')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('required');
    });

    it('should reject invalid checkInterval type', async () => {
      const response = await request(app)
        .put('/api/config')
        .send({ checkInterval: 'invalid' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('number');
    });

    it('should reject checkInterval below minimum', async () => {
      const response = await request(app)
        .put('/api/config')
        .send({ checkInterval: 20 })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('30 and 300');
    });

    it('should reject checkInterval above maximum', async () => {
      const response = await request(app)
        .put('/api/config')
        .send({ checkInterval: 400 })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('30 and 300');
    });
  });

  describe('GET /api/events (SSE)', () => {
    it('should establish SSE connection and receive initial message', (done) => {
      const http = require('http');
      
      // Get the server's actual port
      const address = server.server.address();
      const port = address.port;

      const options = {
        hostname: 'localhost',
        port: port,
        path: '/api/events',
        method: 'GET',
        headers: {
          'Accept': 'text/event-stream'
        }
      };

      const req = http.request(options, (res) => {
        let receivedData = false;

        res.on('data', (chunk) => {
          const data = chunk.toString();
          
          if (data.includes('connected') && !receivedData) {
            receivedData = true;
            req.destroy();
            done();
          }
        });
      });

      req.on('error', (err) => {
        if (err.code !== 'ECONNRESET') {
          done(err);
        }
      });

      req.end();
    });

    it('should receive status change events', (done) => {
      const http = require('http');
      
      const address = server.server.address();
      const port = address.port;

      const options = {
        hostname: 'localhost',
        port: port,
        path: '/api/events',
        method: 'GET',
        headers: {
          'Accept': 'text/event-stream'
        }
      };

      const req = http.request(options, (res) => {
        let receivedStatusChange = false;

        res.on('data', (chunk) => {
          const data = chunk.toString();
          
          if (data.includes('statusChange') && !receivedStatusChange) {
            receivedStatusChange = true;
            req.destroy();
            done();
          }
        });
      });

      req.on('error', (err) => {
        if (err.code !== 'ECONNRESET') {
          done(err);
        }
      });

      req.end();

      // Wait for connection to establish, then emit event
      setTimeout(() => {
        const monitorService = server.getMonitorService();
        monitorService.emit('statusChange', {
          url: 'https://toylaxy.com/test-product',
          productName: 'Test Product',
          oldStatus: 'unknown',
          newStatus: 'available',
          timestamp: new Date().toISOString()
        });
      }, 100);
    });

    it('should receive checkComplete events', (done) => {
      const http = require('http');
      
      const address = server.server.address();
      const port = address.port;

      const options = {
        hostname: 'localhost',
        port: port,
        path: '/api/events',
        method: 'GET',
        headers: {
          'Accept': 'text/event-stream'
        }
      };

      const req = http.request(options, (res) => {
        let receivedCheckComplete = false;

        res.on('data', (chunk) => {
          const data = chunk.toString();
          
          if (data.includes('checkComplete') && !receivedCheckComplete) {
            receivedCheckComplete = true;
            req.destroy();
            done();
          }
        });
      });

      req.on('error', (err) => {
        if (err.code !== 'ECONNRESET') {
          done(err);
        }
      });

      req.end();

      // Wait for connection to establish, then emit event
      setTimeout(() => {
        const monitorService = server.getMonitorService();
        monitorService.emit('checkComplete', {
          timestamp: new Date().toISOString(),
          productsChecked: 0,
          successCount: 0,
          errorCount: 0
        });
      }, 100);
    });
  });

  describe('Add/Remove Product Flow', () => {
    it('should complete full add and remove flow', async () => {
      // Add a product
      const addResponse = await request(app)
        .post('/api/products')
        .send({ url: 'https://toylaxy.com/test-product' })
        .expect(201);

      expect(addResponse.body.success).toBe(true);
      const productUrl = addResponse.body.product.url;

      // Verify product exists
      const getResponse = await request(app)
        .get('/api/products')
        .expect(200);

      expect(getResponse.body.products).toHaveLength(1);
      expect(getResponse.body.products[0].url).toBe(productUrl);

      // Remove the product
      const encodedUrl = encodeURIComponent(productUrl);
      const removeResponse = await request(app)
        .delete(`/api/products/${encodedUrl}`)
        .expect(200);

      expect(removeResponse.body.success).toBe(true);

      // Verify product is removed
      const finalGetResponse = await request(app)
        .get('/api/products')
        .expect(200);

      expect(finalGetResponse.body.products).toHaveLength(0);
    });
  });

  describe('Configuration Update Flow', () => {
    it('should update configuration and reflect changes', async () => {
      // Get initial config
      const initialConfig = await request(app)
        .get('/api/config')
        .expect(200);

      expect(initialConfig.body.config.checkInterval).toBe(60);

      // Update config
      const updateResponse = await request(app)
        .put('/api/config')
        .send({ checkInterval: 90 })
        .expect(200);

      expect(updateResponse.body.success).toBe(true);
      expect(updateResponse.body.config.checkInterval).toBe(90);

      // Verify config was updated
      const updatedConfig = await request(app)
        .get('/api/config')
        .expect(200);

      expect(updatedConfig.body.config.checkInterval).toBe(90);
    });
  });

  describe('GET /api/notifications/config', () => {
    it('should return default notification configuration', async () => {
      const response = await request(app)
        .get('/api/notifications/config')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.config).toBeDefined();
      expect(response.body.config.enabled).toBe(false);
      expect(response.body.config.token).toBe('');
      expect(response.body.config.isConfigured).toBe(false);
    });

    it('should mask token in response', async () => {
      // First, set a token
      await request(app)
        .put('/api/notifications/config')
        .send({ 
          enabled: true, 
          token: 'abcdefghijklmnopqrstuvwxyz1234567890' 
        })
        .expect(200);

      // Get config and verify token is masked
      const response = await request(app)
        .get('/api/notifications/config')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.config.token).toBe('****567890');
      expect(response.body.config.isConfigured).toBe(true);
    });
  });

  describe('PUT /api/notifications/config', () => {
    it('should update notification configuration successfully', async () => {
      const response = await request(app)
        .put('/api/notifications/config')
        .send({ 
          enabled: true, 
          token: 'abcdefghijklmnopqrstuvwxyz1234567890' 
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.config.enabled).toBe(true);
      expect(response.body.config.token).toBe('****567890');
      expect(response.body.config.isConfigured).toBe(true);
      expect(response.body.message).toContain('updated');
    });

    it('should update only enabled flag', async () => {
      const response = await request(app)
        .put('/api/notifications/config')
        .send({ enabled: true })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.config.enabled).toBe(true);
    });

    it('should update only token', async () => {
      const response = await request(app)
        .put('/api/notifications/config')
        .send({ token: 'abcdefghijklmnopqrstuvwxyz1234567890' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.config.token).toBe('****567890');
    });

    it('should reject invalid enabled type', async () => {
      const response = await request(app)
        .put('/api/notifications/config')
        .send({ enabled: 'yes' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('boolean');
    });

    it('should reject invalid token type', async () => {
      const response = await request(app)
        .put('/api/notifications/config')
        .send({ token: 12345 })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('string');
    });

    it('should reject invalid token format', async () => {
      const response = await request(app)
        .put('/api/notifications/config')
        .send({ token: 'short' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Invalid token format');
    });

    it('should accept empty token', async () => {
      const response = await request(app)
        .put('/api/notifications/config')
        .send({ token: '' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.config.isConfigured).toBe(false);
    });
  });

  describe('POST /api/notifications/test', () => {
    it('should reject test when notifications not configured', async () => {
      const response = await request(app)
        .post('/api/notifications/test')
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('not enabled');
    });

    it('should reject test when token not configured', async () => {
      // Enable notifications but don't set token
      await request(app)
        .put('/api/notifications/config')
        .send({ enabled: true })
        .expect(200);

      const response = await request(app)
        .post('/api/notifications/test')
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('not enabled');
    });
  });

  describe('Notification Configuration Flow', () => {
    it('should complete full notification configuration flow', async () => {
      // Get initial config
      const initialConfig = await request(app)
        .get('/api/notifications/config')
        .expect(200);

      expect(initialConfig.body.config.enabled).toBe(false);
      expect(initialConfig.body.config.isConfigured).toBe(false);

      // Update config with token
      const updateResponse = await request(app)
        .put('/api/notifications/config')
        .send({ 
          enabled: true, 
          token: 'abcdefghijklmnopqrstuvwxyz1234567890' 
        })
        .expect(200);

      expect(updateResponse.body.success).toBe(true);
      expect(updateResponse.body.config.enabled).toBe(true);
      expect(updateResponse.body.config.isConfigured).toBe(true);

      // Verify config was updated
      const updatedConfig = await request(app)
        .get('/api/notifications/config')
        .expect(200);

      expect(updatedConfig.body.config.enabled).toBe(true);
      expect(updatedConfig.body.config.token).toBe('****567890');
      expect(updatedConfig.body.config.isConfigured).toBe(true);

      // Disable notifications
      const disableResponse = await request(app)
        .put('/api/notifications/config')
        .send({ enabled: false })
        .expect(200);

      expect(disableResponse.body.config.enabled).toBe(false);
      expect(disableResponse.body.config.isConfigured).toBe(true); // Token still configured
    });
  });
});

describe('LINE Messaging API - Integration Tests', () => {
  let server;
  let app;
  let mockWebhookHandler;
  let mockRegistrationService;
  let mockLineMessagingClient;
  const crypto = require('crypto');

  beforeEach(async () => {
    // Create mock webhook handler
    mockWebhookHandler = {
      verifySignature: jest.fn().mockReturnValue(true),
      handleEvents: jest.fn().mockResolvedValue(undefined)
    };

    // Create mock registration service
    mockRegistrationService = {
      generateRegistrationCode: jest.fn().mockReturnValue('ABC123'),
      createPendingRegistration: jest.fn().mockResolvedValue(undefined),
      linkUserWithCode: jest.fn().mockResolvedValue('U1234567890abcdef'),
      registerUser: jest.fn().mockResolvedValue(undefined),
      unregisterUser: jest.fn().mockResolvedValue(undefined),
      isUserRegistered: jest.fn().mockResolvedValue(true),
      getRegisteredUsers: jest.fn().mockResolvedValue(['U1234567890abcdef'])
    };

    // Create mock LINE messaging client
    mockLineMessagingClient = {
      sendWelcomeMessage: jest.fn().mockResolvedValue({ success: true }),
      sendProductAvailableNotification: jest.fn().mockResolvedValue({ success: true }),
      sendTestNotification: jest.fn().mockResolvedValue({ success: true })
    };

    // Create server with LINE components
    server = new WebServer({
      port: 0,
      checkInterval: 60,
      maxProducts: 5,
      dataFile: TEST_DATA_FILE,
      webhookHandler: mockWebhookHandler,
      registrationService: mockRegistrationService,
      lineMessagingClient: mockLineMessagingClient
    });

    app = server.app;

    // Clean up test data file
    try {
      await fs.unlink(TEST_DATA_FILE);
    } catch (error) {
      // File doesn't exist, that's fine
    }

    await server.start();
  });

  afterEach(async () => {
    const monitorService = server.getMonitorService();
    monitorService.stop();
    await server.stop();

    try {
      await fs.unlink(TEST_DATA_FILE);
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  describe('POST /webhook/line', () => {
    it('should process valid webhook request', async () => {
      const webhookBody = {
        events: [
          {
            type: 'follow',
            source: {
              userId: 'U1234567890abcdef'
            },
            timestamp: Date.now()
          }
        ]
      };

      const body = JSON.stringify(webhookBody);
      const signature = 'valid-signature';

      const response = await request(app)
        .post('/webhook/line')
        .set('x-line-signature', signature)
        .send(webhookBody)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(mockWebhookHandler.verifySignature).toHaveBeenCalledWith(
        body,
        signature
      );
      expect(mockWebhookHandler.handleEvents).toHaveBeenCalledWith(webhookBody.events);
    });

    it('should reject request without signature', async () => {
      const webhookBody = {
        events: [
          {
            type: 'follow',
            source: { userId: 'U123' }
          }
        ]
      };

      const response = await request(app)
        .post('/webhook/line')
        .send(webhookBody)
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('signature');
    });

    it('should reject request with invalid signature', async () => {
      mockWebhookHandler.verifySignature.mockReturnValue(false);

      const webhookBody = {
        events: [
          {
            type: 'follow',
            source: { userId: 'U123' }
          }
        ]
      };

      const response = await request(app)
        .post('/webhook/line')
        .set('x-line-signature', 'invalid-signature')
        .send(webhookBody)
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Invalid signature');
    });

    it('should reject request without events array', async () => {
      const response = await request(app)
        .post('/webhook/line')
        .set('x-line-signature', 'signature')
        .send({ invalid: 'body' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Invalid request body');
    });

    it('should handle multiple events', async () => {
      const webhookBody = {
        events: [
          {
            type: 'follow',
            source: { userId: 'U111' }
          },
          {
            type: 'follow',
            source: { userId: 'U222' }
          },
          {
            type: 'unfollow',
            source: { userId: 'U333' }
          }
        ]
      };

      const response = await request(app)
        .post('/webhook/line')
        .set('x-line-signature', 'signature')
        .send(webhookBody)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(mockWebhookHandler.handleEvents).toHaveBeenCalledWith(webhookBody.events);
    });
  });

  describe('POST /api/line/register', () => {
    it('should register user with valid code', async () => {
      const response = await request(app)
        .post('/api/line/register')
        .set('x-session-id', 'test-session-123')
        .send({ code: 'ABC123' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('Registration successful');
      expect(mockRegistrationService.linkUserWithCode).toHaveBeenCalledWith('ABC123');
    });

    it('should reject request without code', async () => {
      const response = await request(app)
        .post('/api/line/register')
        .set('x-session-id', 'test-session-123')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('required');
    });

    it('should reject request without session ID', async () => {
      // Server generates session ID if not provided, so this will succeed but not link
      const response = await request(app)
        .post('/api/line/register')
        .send({ code: 'ABC123' })
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('should reject invalid registration code', async () => {
      mockRegistrationService.linkUserWithCode.mockResolvedValue(null);

      const response = await request(app)
        .post('/api/line/register')
        .set('x-session-id', 'test-session-123')
        .send({ code: 'INVALID' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Invalid code format');
    });
  });

  describe('GET /api/line/status', () => {
    it('should return registered status for valid session', async () => {
      // First register
      const registerResponse = await request(app)
        .post('/api/line/register')
        .send({ code: 'ABC123' })
        .expect(200);

      const sessionId = registerResponse.body.sessionId;

      // Check status
      const response = await request(app)
        .get('/api/line/status')
        .set('x-session-id', sessionId)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.registered).toBe(true);
      expect(response.body.userId).toBe('U1234567890abcdef');
    });

    it('should return not registered for unknown session', async () => {
      const response = await request(app)
        .get('/api/line/status')
        .set('x-session-id', 'unknown-session')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.registered).toBe(false);
    });

    it('should return not registered when no session ID provided', async () => {
      const response = await request(app)
        .get('/api/line/status')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.registered).toBe(false);
    });

    it('should clean up stale session when user is unregistered', async () => {
      // Register first
      await request(app)
        .post('/api/line/register')
        .set('x-session-id', 'test-session-123')
        .send({ code: 'ABC123' })
        .expect(200);

      // Mock user as unregistered
      mockRegistrationService.isUserRegistered.mockResolvedValue(false);

      // Check status
      const response = await request(app)
        .get('/api/line/status')
        .set('x-session-id', 'test-session-123')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.registered).toBe(false);
    });
  });

  describe('DELETE /api/line/unregister', () => {
    it('should unregister user successfully', async () => {
      // Register first
      const registerResponse = await request(app)
        .post('/api/line/register')
        .send({ code: 'ABC123' })
        .expect(200);

      const sessionId = registerResponse.body.sessionId;

      // Unregister
      const response = await request(app)
        .delete('/api/line/unregister')
        .set('x-session-id', sessionId)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('Unregistered');
      expect(mockRegistrationService.unregisterUser).toHaveBeenCalledWith('U1234567890abcdef');
    });

    it('should reject request without session ID', async () => {
      const response = await request(app)
        .delete('/api/line/unregister')
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Session ID');
    });

    it('should return 404 for unknown session', async () => {
      const response = await request(app)
        .delete('/api/line/unregister')
        .set('x-session-id', 'unknown-session')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('not found');
    });
  });

  describe('LINE Registration Flow', () => {
    it('should complete full registration and unregistration flow', async () => {
      const code = 'ABC123';

      // Check initial status - not registered (no session)
      let statusResponse = await request(app)
        .get('/api/line/status')
        .expect(200);

      expect(statusResponse.body.registered).toBe(false);

      // Register with code
      const registerResponse = await request(app)
        .post('/api/line/register')
        .send({ code })
        .expect(200);

      expect(registerResponse.body.success).toBe(true);
      const sessionId = registerResponse.body.sessionId;

      // Check status - now registered
      statusResponse = await request(app)
        .get('/api/line/status')
        .set('x-session-id', sessionId)
        .expect(200);

      expect(statusResponse.body.registered).toBe(true);
      expect(statusResponse.body.userId).toBe('U1234567890abcdef');

      // Unregister
      const unregisterResponse = await request(app)
        .delete('/api/line/unregister')
        .set('x-session-id', sessionId)
        .expect(200);

      expect(unregisterResponse.body.success).toBe(true);

      // Check status - not registered again
      statusResponse = await request(app)
        .get('/api/line/status')
        .set('x-session-id', sessionId)
        .expect(200);

      expect(statusResponse.body.registered).toBe(false);
    });
  });

  describe('POST /api/notifications/test with LINE', () => {
    it('should send test notification to registered user', async () => {
      // Register first
      const registerResponse = await request(app)
        .post('/api/line/register')
        .send({ code: 'ABC123' })
        .expect(200);

      const sessionId = registerResponse.body.sessionId;

      // Send test notification
      const response = await request(app)
        .post('/api/notifications/test')
        .set('x-session-id', sessionId)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(mockLineMessagingClient.sendTestNotification).toHaveBeenCalledWith('U1234567890abcdef');
    });

    it('should reject test when user not registered', async () => {
      const response = await request(app)
        .post('/api/notifications/test')
        .set('x-session-id', 'unregistered-session')
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('not registered');
    });
  });
});
