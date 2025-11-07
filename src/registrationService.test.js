const RegistrationService = require('./registrationService');
const fs = require('fs').promises;
const path = require('path');

const TEST_DATA_FILE = './data/test-registration.json';

describe('RegistrationService - Integration Tests', () => {
  let registrationService;
  let mockStorage;

  beforeEach(async () => {
    // Create mock storage
    mockStorage = {
      data: {
        products: [],
        config: {},
        lineUsers: {
          registered: [],
          pending: []
        }
      },
      async loadData() {
        return JSON.parse(JSON.stringify(this.data));
      },
      async saveData(data) {
        this.data = JSON.parse(JSON.stringify(data));
      }
    };

    registrationService = new RegistrationService(mockStorage);
  });

  describe('generateRegistrationCode', () => {
    it('should generate 6-character alphanumeric code', () => {
      const code = registrationService.generateRegistrationCode();
      
      expect(code).toHaveLength(6);
      expect(code).toMatch(/^[A-Z0-9]{6}$/);
    });

    it('should generate unique codes', () => {
      const codes = new Set();
      
      for (let i = 0; i < 100; i++) {
        codes.add(registrationService.generateRegistrationCode());
      }
      
      // Should have high uniqueness (allow for small collision chance)
      expect(codes.size).toBeGreaterThan(95);
    });
  });

  describe('createPendingRegistration', () => {
    it('should create pending registration with expiry', async () => {
      const userId = 'U1234567890abcdef';
      const code = 'ABC123';
      
      await registrationService.createPendingRegistration(userId, code);
      
      const data = await mockStorage.loadData();
      expect(data.lineUsers.pending).toHaveLength(1);
      expect(data.lineUsers.pending[0].userId).toBe(userId);
      expect(data.lineUsers.pending[0].code).toBe(code);
      expect(data.lineUsers.pending[0].createdAt).toBeDefined();
      expect(data.lineUsers.pending[0].expiresAt).toBeDefined();
      
      // Verify expiry is 10 minutes from now
      const expiryDuration = data.lineUsers.pending[0].expiresAt - data.lineUsers.pending[0].createdAt;
      expect(expiryDuration).toBe(10 * 60 * 1000);
    });

    it('should replace existing pending registration for same user', async () => {
      const userId = 'U1234567890abcdef';
      
      await registrationService.createPendingRegistration(userId, 'CODE1');
      await registrationService.createPendingRegistration(userId, 'CODE2');
      
      const data = await mockStorage.loadData();
      expect(data.lineUsers.pending).toHaveLength(1);
      expect(data.lineUsers.pending[0].code).toBe('CODE2');
    });

    it('should initialize lineUsers structure if missing', async () => {
      mockStorage.data = { products: [], config: {} };
      
      await registrationService.createPendingRegistration('U123', 'ABC123');
      
      const data = await mockStorage.loadData();
      expect(data.lineUsers).toBeDefined();
      expect(data.lineUsers.registered).toEqual([]);
      expect(data.lineUsers.pending).toHaveLength(1);
    });
  });

  describe('linkUserWithCode', () => {
    it('should return userId for valid non-expired code', async () => {
      const userId = 'U1234567890abcdef';
      const code = 'ABC123';
      
      await registrationService.createPendingRegistration(userId, code);
      
      const linkedUserId = await registrationService.linkUserWithCode(code);
      
      expect(linkedUserId).toBe(userId);
    });

    it('should remove pending registration after successful link', async () => {
      const userId = 'U1234567890abcdef';
      const code = 'ABC123';
      
      await registrationService.createPendingRegistration(userId, code);
      await registrationService.linkUserWithCode(code);
      
      const data = await mockStorage.loadData();
      expect(data.lineUsers.pending).toHaveLength(0);
    });

    it('should return null for invalid code', async () => {
      const result = await registrationService.linkUserWithCode('INVALID');
      
      expect(result).toBeNull();
    });

    it('should return null for expired code', async () => {
      const userId = 'U1234567890abcdef';
      const code = 'ABC123';
      
      // Create expired registration
      mockStorage.data.lineUsers.pending.push({
        userId,
        code,
        createdAt: Date.now() - (20 * 60 * 1000), // 20 minutes ago
        expiresAt: Date.now() - (10 * 60 * 1000)  // Expired 10 minutes ago
      });
      
      const result = await registrationService.linkUserWithCode(code);
      
      expect(result).toBeNull();
    });

    it('should return null when lineUsers structure is missing', async () => {
      mockStorage.data = { products: [], config: {} };
      
      const result = await registrationService.linkUserWithCode('ABC123');
      
      expect(result).toBeNull();
    });
  });

  describe('registerUser', () => {
    it('should add user to registered list', async () => {
      const userId = 'U1234567890abcdef';
      
      await registrationService.registerUser(userId);
      
      const data = await mockStorage.loadData();
      expect(data.lineUsers.registered).toContain(userId);
    });

    it('should not add duplicate user', async () => {
      const userId = 'U1234567890abcdef';
      
      await registrationService.registerUser(userId);
      await registrationService.registerUser(userId);
      
      const data = await mockStorage.loadData();
      expect(data.lineUsers.registered).toHaveLength(1);
    });

    it('should initialize lineUsers structure if missing', async () => {
      mockStorage.data = { products: [], config: {} };
      
      await registrationService.registerUser('U123');
      
      const data = await mockStorage.loadData();
      expect(data.lineUsers).toBeDefined();
      expect(data.lineUsers.registered).toContain('U123');
    });
  });

  describe('unregisterUser', () => {
    it('should remove user from registered list', async () => {
      const userId = 'U1234567890abcdef';
      
      await registrationService.registerUser(userId);
      await registrationService.unregisterUser(userId);
      
      const data = await mockStorage.loadData();
      expect(data.lineUsers.registered).not.toContain(userId);
    });

    it('should remove pending registrations for user', async () => {
      const userId = 'U1234567890abcdef';
      
      await registrationService.createPendingRegistration(userId, 'ABC123');
      await registrationService.registerUser(userId);
      await registrationService.unregisterUser(userId);
      
      const data = await mockStorage.loadData();
      expect(data.lineUsers.registered).not.toContain(userId);
      expect(data.lineUsers.pending).toHaveLength(0);
    });

    it('should handle unregistering non-existent user', async () => {
      await registrationService.unregisterUser('U999');
      
      const data = await mockStorage.loadData();
      expect(data.lineUsers.registered).toHaveLength(0);
    });
  });

  describe('getRegisteredUsers', () => {
    it('should return all registered users', async () => {
      await registrationService.registerUser('U111');
      await registrationService.registerUser('U222');
      await registrationService.registerUser('U333');
      
      const users = await registrationService.getRegisteredUsers();
      
      expect(users).toHaveLength(3);
      expect(users).toContain('U111');
      expect(users).toContain('U222');
      expect(users).toContain('U333');
    });

    it('should return empty array when no users registered', async () => {
      const users = await registrationService.getRegisteredUsers();
      
      expect(users).toEqual([]);
    });

    it('should return empty array when lineUsers structure is missing', async () => {
      mockStorage.data = { products: [], config: {} };
      
      const users = await registrationService.getRegisteredUsers();
      
      expect(users).toEqual([]);
    });
  });

  describe('isUserRegistered', () => {
    it('should return true for registered user', async () => {
      const userId = 'U1234567890abcdef';
      
      await registrationService.registerUser(userId);
      
      const isRegistered = await registrationService.isUserRegistered(userId);
      
      expect(isRegistered).toBe(true);
    });

    it('should return false for non-registered user', async () => {
      const isRegistered = await registrationService.isUserRegistered('U999');
      
      expect(isRegistered).toBe(false);
    });

    it('should return false when lineUsers structure is missing', async () => {
      mockStorage.data = { products: [], config: {} };
      
      const isRegistered = await registrationService.isUserRegistered('U123');
      
      expect(isRegistered).toBe(false);
    });
  });

  describe('cleanupExpiredCodes', () => {
    it('should remove expired codes', async () => {
      const now = Date.now();
      
      // Add expired code
      mockStorage.data.lineUsers.pending.push({
        userId: 'U111',
        code: 'EXP123',
        createdAt: now - (20 * 60 * 1000),
        expiresAt: now - (10 * 60 * 1000)
      });
      
      // Add valid code
      mockStorage.data.lineUsers.pending.push({
        userId: 'U222',
        code: 'VAL456',
        createdAt: now,
        expiresAt: now + (10 * 60 * 1000)
      });
      
      const removedCount = await registrationService.cleanupExpiredCodes();
      
      expect(removedCount).toBe(1);
      
      const data = await mockStorage.loadData();
      expect(data.lineUsers.pending).toHaveLength(1);
      expect(data.lineUsers.pending[0].code).toBe('VAL456');
    });

    it('should return 0 when no codes to clean up', async () => {
      const removedCount = await registrationService.cleanupExpiredCodes();
      
      expect(removedCount).toBe(0);
    });

    it('should return 0 when lineUsers structure is missing', async () => {
      mockStorage.data = { products: [], config: {} };
      
      const removedCount = await registrationService.cleanupExpiredCodes();
      
      expect(removedCount).toBe(0);
    });
  });

  describe('Full Registration Flow', () => {
    it('should complete full registration flow', async () => {
      const userId = 'U1234567890abcdef';
      const code = registrationService.generateRegistrationCode();
      
      // Create pending registration
      await registrationService.createPendingRegistration(userId, code);
      
      // Verify pending
      let data = await mockStorage.loadData();
      expect(data.lineUsers.pending).toHaveLength(1);
      
      // Link with code
      const linkedUserId = await registrationService.linkUserWithCode(code);
      expect(linkedUserId).toBe(userId);
      
      // Verify pending removed
      data = await mockStorage.loadData();
      expect(data.lineUsers.pending).toHaveLength(0);
      
      // Register user
      await registrationService.registerUser(userId);
      
      // Verify registered
      const isRegistered = await registrationService.isUserRegistered(userId);
      expect(isRegistered).toBe(true);
      
      // Get all users
      const users = await registrationService.getRegisteredUsers();
      expect(users).toContain(userId);
      
      // Unregister
      await registrationService.unregisterUser(userId);
      
      // Verify unregistered
      const stillRegistered = await registrationService.isUserRegistered(userId);
      expect(stillRegistered).toBe(false);
    });
  });
});
