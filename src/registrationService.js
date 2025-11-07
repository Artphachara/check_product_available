/**
 * Registration Service
 * Manages user registration codes and linking for LINE Messaging API
 */

class RegistrationService {
  constructor(storage) {
    this.storage = storage;
  }

  /**
   * Generate a 6-character alphanumeric registration code
   * @returns {string} 6-character code (uppercase letters and numbers)
   */
  generateRegistrationCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  /**
   * Create a pending registration with expiry
   * @param {string} userId - LINE User ID
   * @param {string} code - Registration code
   * @returns {Promise<void>}
   */
  async createPendingRegistration(userId, code) {
    const data = await this.storage.loadData();
    
    // Initialize lineUsers structure if it doesn't exist
    if (!data.lineUsers) {
      data.lineUsers = {
        registered: [],
        pending: []
      };
    }
    
    const now = Date.now();
    const expiresAt = now + (10 * 60 * 1000); // 10 minutes from now
    
    const pendingRegistration = {
      userId,
      code,
      createdAt: now,
      expiresAt
    };
    
    // Remove any existing pending registration for this user
    data.lineUsers.pending = data.lineUsers.pending.filter(
      p => p.userId !== userId
    );
    
    // Add new pending registration
    data.lineUsers.pending.push(pendingRegistration);
    
    await this.storage.saveData(data);
  }

  /**
   * Link user with registration code
   * @param {string} code - Registration code to validate
   * @returns {Promise<string|null>} userId if valid, null if invalid/expired
   */
  async linkUserWithCode(code) {
    const data = await this.storage.loadData();
    
    if (!data.lineUsers || !data.lineUsers.pending) {
      return null;
    }
    
    const now = Date.now();
    
    // Find pending registration with matching code
    const pending = data.lineUsers.pending.find(
      p => p.code === code && p.expiresAt > now
    );
    
    if (!pending) {
      return null;
    }
    
    // Remove the pending registration after successful validation
    data.lineUsers.pending = data.lineUsers.pending.filter(
      p => p.code !== code
    );
    
    await this.storage.saveData(data);
    
    return pending.userId;
  }

  /**
   * Register a user (add to registered list)
   * @param {string} userId - LINE User ID
   * @returns {Promise<void>}
   */
  async registerUser(userId) {
    const data = await this.storage.loadData();
    
    // Initialize lineUsers structure if it doesn't exist
    if (!data.lineUsers) {
      data.lineUsers = {
        registered: [],
        pending: []
      };
    }
    
    // Add user if not already registered
    if (!data.lineUsers.registered.includes(userId)) {
      data.lineUsers.registered.push(userId);
      await this.storage.saveData(data);
    }
  }

  /**
   * Unregister a user (remove from registered list)
   * @param {string} userId - LINE User ID
   * @returns {Promise<void>}
   */
  async unregisterUser(userId) {
    const data = await this.storage.loadData();
    
    if (!data.lineUsers || !data.lineUsers.registered) {
      return;
    }
    
    // Remove user from registered list
    data.lineUsers.registered = data.lineUsers.registered.filter(
      id => id !== userId
    );
    
    // Also remove any pending registrations for this user
    if (data.lineUsers.pending) {
      data.lineUsers.pending = data.lineUsers.pending.filter(
        p => p.userId !== userId
      );
    }
    
    await this.storage.saveData(data);
  }

  /**
   * Get all registered user IDs
   * @returns {Promise<string[]>} Array of LINE User IDs
   */
  async getRegisteredUsers() {
    const data = await this.storage.loadData();
    
    if (!data.lineUsers || !data.lineUsers.registered) {
      return [];
    }
    
    return data.lineUsers.registered;
  }

  /**
   * Check if a user is registered
   * @param {string} userId - LINE User ID
   * @returns {Promise<boolean>} True if registered, false otherwise
   */
  async isUserRegistered(userId) {
    const data = await this.storage.loadData();
    
    if (!data.lineUsers || !data.lineUsers.registered) {
      return false;
    }
    
    return data.lineUsers.registered.includes(userId);
  }

  /**
   * Clean up expired registration codes (older than 10 minutes)
   * @returns {Promise<number>} Number of codes removed
   */
  async cleanupExpiredCodes() {
    const data = await this.storage.loadData();
    
    if (!data.lineUsers || !data.lineUsers.pending) {
      return 0;
    }
    
    const now = Date.now();
    const initialCount = data.lineUsers.pending.length;
    
    // Remove expired codes
    data.lineUsers.pending = data.lineUsers.pending.filter(
      p => p.expiresAt > now
    );
    
    const removedCount = initialCount - data.lineUsers.pending.length;
    
    if (removedCount > 0) {
      await this.storage.saveData(data);
    }
    
    return removedCount;
  }
}

module.exports = RegistrationService;
