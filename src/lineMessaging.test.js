const LineMessagingClient = require('./lineMessaging');
const https = require('https');

// Mock https module
jest.mock('https');

describe('LineMessagingClient - Integration Tests', () => {
  let client;
  const mockChannelAccessToken = 'test-channel-access-token-1234567890';
  const mockUserId = 'U1234567890abcdef';

  beforeEach(() => {
    client = new LineMessagingClient(mockChannelAccessToken);
    jest.clearAllMocks();
  });

  describe('sendPushMessage', () => {
    it('should send push message successfully', async () => {
      // Mock successful HTTPS request
      const mockRequest = {
        write: jest.fn(),
        end: jest.fn(),
        on: jest.fn()
      };

      https.request.mockImplementation((options, callback) => {
        // Simulate successful response
        const mockResponse = {
          statusCode: 200,
          on: jest.fn((event, handler) => {
            if (event === 'data') {
              handler('{}');
            } else if (event === 'end') {
              handler();
            }
          })
        };
        
        callback(mockResponse);
        return mockRequest;
      });

      const messages = [{ type: 'text', text: 'Test message' }];
      const result = await client.sendPushMessage(mockUserId, messages);

      expect(result.success).toBe(true);
      expect(result.statusCode).toBe(200);
      expect(https.request).toHaveBeenCalledWith(
        expect.objectContaining({
          hostname: 'api.line.me',
          path: '/v2/bot/message/push',
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${mockChannelAccessToken}`
          })
        }),
        expect.any(Function)
      );
    });

    it('should reject when channel access token is not configured', async () => {
      const clientWithoutToken = new LineMessagingClient(null);
      const messages = [{ type: 'text', text: 'Test' }];

      await expect(
        clientWithoutToken.sendPushMessage(mockUserId, messages)
      ).rejects.toThrow('Channel Access Token is not configured');
    });

    it('should reject when userId is missing', async () => {
      const messages = [{ type: 'text', text: 'Test' }];

      await expect(
        client.sendPushMessage(null, messages)
      ).rejects.toThrow('User ID is required');
    });

    it('should reject when messages array is empty', async () => {
      await expect(
        client.sendPushMessage(mockUserId, [])
      ).rejects.toThrow('Messages must be a non-empty array');
    });

    it('should handle LINE API error response', async () => {
      const mockRequest = {
        write: jest.fn(),
        end: jest.fn(),
        on: jest.fn()
      };

      https.request.mockImplementation((options, callback) => {
        const mockResponse = {
          statusCode: 400,
          on: jest.fn((event, handler) => {
            if (event === 'data') {
              handler('{"message":"Invalid request"}');
            } else if (event === 'end') {
              handler();
            }
          })
        };
        
        callback(mockResponse);
        return mockRequest;
      });

      const messages = [{ type: 'text', text: 'Test' }];

      await expect(
        client.sendPushMessage(mockUserId, messages)
      ).rejects.toThrow('LINE API error: 400');
    });

    it('should handle network error', async () => {
      const mockRequest = {
        write: jest.fn(),
        end: jest.fn(),
        on: jest.fn((event, handler) => {
          if (event === 'error') {
            handler(new Error('Network error'));
          }
        })
      };

      https.request.mockReturnValue(mockRequest);

      const messages = [{ type: 'text', text: 'Test' }];

      await expect(
        client.sendPushMessage(mockUserId, messages)
      ).rejects.toThrow('Failed to send LINE message: Network error');
    });
  });

  describe('sendProductAvailableNotification', () => {
    it('should send product notification with correct format', async () => {
      const mockRequest = {
        write: jest.fn(),
        end: jest.fn(),
        on: jest.fn()
      };

      https.request.mockImplementation((options, callback) => {
        const mockResponse = {
          statusCode: 200,
          on: jest.fn((event, handler) => {
            if (event === 'data') {
              handler('{}');
            } else if (event === 'end') {
              handler();
            }
          })
        };
        
        callback(mockResponse);
        return mockRequest;
      });

      const product = {
        name: 'Test Product',
        url: 'https://toylaxy.com/test-product'
      };

      const result = await client.sendProductAvailableNotification(mockUserId, product);

      expect(result.success).toBe(true);
      expect(mockRequest.write).toHaveBeenCalled();
      
      const writtenData = JSON.parse(mockRequest.write.mock.calls[0][0]);
      expect(writtenData.to).toBe(mockUserId);
      expect(writtenData.messages[0].text).toContain('🎉 Product Available!');
      expect(writtenData.messages[0].text).toContain('Test Product');
      expect(writtenData.messages[0].text).toContain('https://toylaxy.com/test-product');
    });
  });

  describe('sendWelcomeMessage', () => {
    it('should send welcome message with registration code', async () => {
      const mockRequest = {
        write: jest.fn(),
        end: jest.fn(),
        on: jest.fn()
      };

      https.request.mockImplementation((options, callback) => {
        const mockResponse = {
          statusCode: 200,
          on: jest.fn((event, handler) => {
            if (event === 'data') {
              handler('{}');
            } else if (event === 'end') {
              handler();
            }
          })
        };
        
        callback(mockResponse);
        return mockRequest;
      });

      const registrationCode = 'ABC123';
      const result = await client.sendWelcomeMessage(mockUserId, registrationCode);

      expect(result.success).toBe(true);
      
      const writtenData = JSON.parse(mockRequest.write.mock.calls[0][0]);
      expect(writtenData.messages[0].text).toContain('Welcome to Product Availability Monitor!');
      expect(writtenData.messages[0].text).toContain('ABC123');
      expect(writtenData.messages[0].text).toContain('10 minutes');
    });
  });

  describe('sendTestNotification', () => {
    it('should send test notification', async () => {
      const mockRequest = {
        write: jest.fn(),
        end: jest.fn(),
        on: jest.fn()
      };

      https.request.mockImplementation((options, callback) => {
        const mockResponse = {
          statusCode: 200,
          on: jest.fn((event, handler) => {
            if (event === 'data') {
              handler('{}');
            } else if (event === 'end') {
              handler();
            }
          })
        };
        
        callback(mockResponse);
        return mockRequest;
      });

      const result = await client.sendTestNotification(mockUserId);

      expect(result.success).toBe(true);
      
      const writtenData = JSON.parse(mockRequest.write.mock.calls[0][0]);
      expect(writtenData.messages[0].text).toContain('✅ Test Notification');
      expect(writtenData.messages[0].text).toContain('working correctly');
    });
  });
});
