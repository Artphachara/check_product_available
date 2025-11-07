const WebhookHandler = require('./webhookHandler');
const crypto = require('crypto');

describe('WebhookHandler - Integration Tests', () => {
  let webhookHandler;
  let mockRegistrationService;
  let mockLineMessagingClient;
  const channelSecret = 'test-channel-secret-1234567890';

  beforeEach(() => {
    // Mock registration service
    mockRegistrationService = {
      generateRegistrationCode: jest.fn().mockReturnValue('ABC123'),
      createPendingRegistration: jest.fn().mockResolvedValue(undefined),
      registerUser: jest.fn().mockResolvedValue(undefined),
      unregisterUser: jest.fn().mockResolvedValue(undefined)
    };

    // Mock LINE messaging client
    mockLineMessagingClient = {
      sendWelcomeMessage: jest.fn().mockResolvedValue({ success: true }),
      sendProductAvailableNotification: jest.fn().mockResolvedValue({ success: true })
    };

    webhookHandler = new WebhookHandler(
      channelSecret,
      mockRegistrationService,
      mockLineMessagingClient
    );
  });

  describe('verifySignature', () => {
    it('should verify valid signature', () => {
      const body = JSON.stringify({ test: 'data' });
      const signature = crypto
        .createHmac('sha256', channelSecret)
        .update(body)
        .digest('base64');

      const isValid = webhookHandler.verifySignature(body, signature);

      expect(isValid).toBe(true);
    });

    it('should reject invalid signature', () => {
      const body = JSON.stringify({ test: 'data' });
      const invalidSignature = 'invalid-signature';

      const isValid = webhookHandler.verifySignature(body, invalidSignature);

      expect(isValid).toBe(false);
    });

    it('should reject signature with wrong secret', () => {
      const body = JSON.stringify({ test: 'data' });
      const wrongSecret = 'wrong-secret';
      const signature = crypto
        .createHmac('sha256', wrongSecret)
        .update(body)
        .digest('base64');

      const isValid = webhookHandler.verifySignature(body, signature);

      expect(isValid).toBe(false);
    });

    it('should reject signature with modified body', () => {
      const body = JSON.stringify({ test: 'data' });
      const signature = crypto
        .createHmac('sha256', channelSecret)
        .update(body)
        .digest('base64');

      const modifiedBody = JSON.stringify({ test: 'modified' });
      const isValid = webhookHandler.verifySignature(modifiedBody, signature);

      expect(isValid).toBe(false);
    });

    it('should handle signature verification errors gracefully', () => {
      const isValid = webhookHandler.verifySignature(null, 'signature');

      expect(isValid).toBe(false);
    });
  });

  describe('handleFollowEvent', () => {
    it('should process follow event successfully', async () => {
      const event = {
        type: 'follow',
        source: {
          userId: 'U1234567890abcdef'
        },
        timestamp: Date.now()
      };

      await webhookHandler.handleFollowEvent(event);

      expect(mockRegistrationService.generateRegistrationCode).toHaveBeenCalled();
      expect(mockRegistrationService.createPendingRegistration).toHaveBeenCalledWith(
        'U1234567890abcdef',
        'ABC123'
      );
      expect(mockRegistrationService.registerUser).toHaveBeenCalledWith('U1234567890abcdef');
      expect(mockLineMessagingClient.sendWelcomeMessage).toHaveBeenCalledWith(
        'U1234567890abcdef',
        'ABC123'
      );
    });

    it('should throw error when registration fails', async () => {
      const event = {
        type: 'follow',
        source: {
          userId: 'U1234567890abcdef'
        }
      };

      mockRegistrationService.createPendingRegistration.mockRejectedValue(
        new Error('Storage error')
      );

      await expect(webhookHandler.handleFollowEvent(event)).rejects.toThrow('Storage error');
    });

    it('should throw error when sending welcome message fails', async () => {
      const event = {
        type: 'follow',
        source: {
          userId: 'U1234567890abcdef'
        }
      };

      mockLineMessagingClient.sendWelcomeMessage.mockRejectedValue(
        new Error('LINE API error')
      );

      await expect(webhookHandler.handleFollowEvent(event)).rejects.toThrow('LINE API error');
    });
  });

  describe('handleUnfollowEvent', () => {
    it('should process unfollow event successfully', async () => {
      const event = {
        type: 'unfollow',
        source: {
          userId: 'U1234567890abcdef'
        },
        timestamp: Date.now()
      };

      await webhookHandler.handleUnfollowEvent(event);

      expect(mockRegistrationService.unregisterUser).toHaveBeenCalledWith('U1234567890abcdef');
    });

    it('should throw error when unregistration fails', async () => {
      const event = {
        type: 'unfollow',
        source: {
          userId: 'U1234567890abcdef'
        }
      };

      mockRegistrationService.unregisterUser.mockRejectedValue(
        new Error('Storage error')
      );

      await expect(webhookHandler.handleUnfollowEvent(event)).rejects.toThrow('Storage error');
    });
  });

  describe('handleEvents', () => {
    it('should process multiple events', async () => {
      const events = [
        {
          type: 'follow',
          source: { userId: 'U111' }
        },
        {
          type: 'follow',
          source: { userId: 'U222' }
        }
      ];

      await webhookHandler.handleEvents(events);

      expect(mockRegistrationService.registerUser).toHaveBeenCalledTimes(2);
      expect(mockLineMessagingClient.sendWelcomeMessage).toHaveBeenCalledTimes(2);
    });

    it('should continue processing after error in one event', async () => {
      const events = [
        {
          type: 'follow',
          source: { userId: 'U111' }
        },
        {
          type: 'follow',
          source: { userId: 'U222' }
        }
      ];

      // Make first event fail
      mockRegistrationService.registerUser
        .mockRejectedValueOnce(new Error('First event error'))
        .mockResolvedValueOnce(undefined);

      await webhookHandler.handleEvents(events);

      // Second event should still be processed
      expect(mockRegistrationService.registerUser).toHaveBeenCalledTimes(2);
    });

    it('should handle invalid events array', async () => {
      await webhookHandler.handleEvents(null);
      
      expect(mockRegistrationService.registerUser).not.toHaveBeenCalled();
    });

    it('should handle events with missing source', async () => {
      const events = [
        {
          type: 'follow'
          // Missing source
        }
      ];

      await webhookHandler.handleEvents(events);

      expect(mockRegistrationService.registerUser).not.toHaveBeenCalled();
    });

    it('should handle events with missing userId', async () => {
      const events = [
        {
          type: 'follow',
          source: {}
          // Missing userId
        }
      ];

      await webhookHandler.handleEvents(events);

      expect(mockRegistrationService.registerUser).not.toHaveBeenCalled();
    });

    it('should handle unhandled event types', async () => {
      const events = [
        {
          type: 'message',
          source: { userId: 'U111' }
        }
      ];

      await webhookHandler.handleEvents(events);

      expect(mockRegistrationService.registerUser).not.toHaveBeenCalled();
    });
  });

  describe('Full Webhook Flow', () => {
    it('should complete follow and unfollow flow', async () => {
      const userId = 'U1234567890abcdef';

      // Follow event
      const followEvent = {
        type: 'follow',
        source: { userId }
      };

      await webhookHandler.handleFollowEvent(followEvent);

      expect(mockRegistrationService.registerUser).toHaveBeenCalledWith(userId);
      expect(mockLineMessagingClient.sendWelcomeMessage).toHaveBeenCalledWith(userId, 'ABC123');

      // Unfollow event
      const unfollowEvent = {
        type: 'unfollow',
        source: { userId }
      };

      await webhookHandler.handleUnfollowEvent(unfollowEvent);

      expect(mockRegistrationService.unregisterUser).toHaveBeenCalledWith(userId);
    });
  });
});
