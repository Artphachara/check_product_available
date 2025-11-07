const fs = require('fs').promises;
const path = require('path');

class StorageService {
  constructor(dataPath = './data/products.json') {
    this.dataPath = dataPath;
    this.statusHistory = [];
    this.config = null;
    this.lineUsers = null;
  }

  async loadProducts() {
    try {
      const data = await fs.readFile(this.dataPath, 'utf8');
      const parsed = JSON.parse(data);
      
      // Load status history if it exists
      if (parsed.statusHistory) {
        this.statusHistory = parsed.statusHistory;
      }
      
      // Load config if it exists, otherwise initialize default
      if (parsed.config) {
        this.config = parsed.config;
      } else {
        this.config = this._getDefaultConfig();
      }
      
      // Load LINE users if it exists, otherwise initialize default
      if (parsed.lineUsers) {
        this.lineUsers = parsed.lineUsers;
      } else {
        this.lineUsers = this._getDefaultLineUsers();
      }
      
      return parsed.products || [];
    } catch (error) {
      if (error.code === 'ENOENT') {
        // File doesn't exist, create it with empty products array
        await this.saveProducts([]);
        return [];
      }
      throw new Error(`Failed to load products: ${error.message}`);
    }
  }

  async saveProducts(products) {
    try {
      // Ensure directory exists
      const dir = path.dirname(this.dataPath);
      await fs.mkdir(dir, { recursive: true });
      
      // Initialize config if not loaded yet
      if (!this.config) {
        this.config = this._getDefaultConfig();
      }
      
      // Initialize lineUsers if not loaded yet
      if (!this.lineUsers) {
        this.lineUsers = this._getDefaultLineUsers();
      }
      
      const data = {
        products,
        statusHistory: this.statusHistory,
        config: this.config,
        lineUsers: this.lineUsers
      };
      
      await fs.writeFile(this.dataPath, JSON.stringify(data, null, 2), 'utf8');
    } catch (error) {
      throw new Error(`Failed to save products: ${error.message}`);
    }
  }

  async addProduct(product) {
    const products = await this.loadProducts();
    
    // Check for duplicate URL
    if (products.some(p => p.url === product.url)) {
      throw new Error('Product with this URL already exists');
    }
    
    // Check 5-product limit
    if (products.length >= 5) {
      throw new Error('Cannot add more than 5 products');
    }
    
    // Add timestamp if not present
    if (!product.addedAt) {
      product.addedAt = new Date().toISOString();
    }
    
    products.push(product);
    await this.saveProducts(products);
    return true;
  }

  async removeProduct(url) {
    const products = await this.loadProducts();
    const filteredProducts = products.filter(p => p.url !== url);
    
    if (filteredProducts.length === products.length) {
      throw new Error('Product not found');
    }
    
    await this.saveProducts(filteredProducts);
  }

  async updateStatus(url, status, timestamp) {
    const products = await this.loadProducts();
    const product = products.find(p => p.url === url);
    
    if (!product) {
      throw new Error('Product not found');
    }
    
    const oldStatus = product.status;
    
    // Update product status
    product.status = status;
    product.lastChecked = timestamp || new Date().toISOString();
    
    // Log status change if status actually changed
    if (oldStatus !== status) {
      this.statusHistory.push({
        url,
        productName: product.productName,
        oldStatus,
        newStatus: status,
        timestamp: product.lastChecked
      });
    }
    
    await this.saveProducts(products);
  }

  getStatusHistory() {
    return this.statusHistory;
  }

  _getDefaultConfig() {
    return {
      notifications: {
        line: {
          enabled: false,
          token: ''
        }
      },
      lineMessaging: {
        channelAccessToken: '',
        channelSecret: '',
        enabled: false
      }
    };
  }

  _getDefaultLineUsers() {
    return {
      registered: [],
      pending: []
    };
  }

  async loadConfig() {
    try {
      const data = await fs.readFile(this.dataPath, 'utf8');
      const parsed = JSON.parse(data);
      
      // Return config if it exists, otherwise return default
      if (parsed.config) {
        this.config = parsed.config;
        return this.config;
      } else {
        this.config = this._getDefaultConfig();
        return this.config;
      }
    } catch (error) {
      if (error.code === 'ENOENT') {
        // File doesn't exist, return default config
        this.config = this._getDefaultConfig();
        return this.config;
      }
      throw new Error(`Failed to load config: ${error.message}`);
    }
  }

  async saveConfig(config) {
    try {
      // Load current data
      let data;
      try {
        const fileData = await fs.readFile(this.dataPath, 'utf8');
        data = JSON.parse(fileData);
      } catch (error) {
        if (error.code === 'ENOENT') {
          // File doesn't exist, create new structure
          data = {
            products: [],
            statusHistory: []
          };
        } else {
          throw error;
        }
      }
      
      // Update config
      this.config = config;
      data.config = config;
      
      // Ensure directory exists
      const dir = path.dirname(this.dataPath);
      await fs.mkdir(dir, { recursive: true });
      
      // Save updated data
      await fs.writeFile(this.dataPath, JSON.stringify(data, null, 2), 'utf8');
    } catch (error) {
      throw new Error(`Failed to save config: ${error.message}`);
    }
  }

  async loadLineMessagingConfig() {
    await this.loadConfig();
    return this.config.lineMessaging || this._getDefaultConfig().lineMessaging;
  }

  async saveLineMessagingConfig(lineMessagingConfig) {
    await this.loadConfig();
    this.config.lineMessaging = lineMessagingConfig;
    await this.saveConfig(this.config);
  }

  async loadRegisteredUsers() {
    try {
      const data = await fs.readFile(this.dataPath, 'utf8');
      const parsed = JSON.parse(data);
      
      if (parsed.lineUsers && parsed.lineUsers.registered) {
        this.lineUsers = parsed.lineUsers;
        return parsed.lineUsers.registered;
      } else {
        this.lineUsers = this._getDefaultLineUsers();
        return [];
      }
    } catch (error) {
      if (error.code === 'ENOENT') {
        this.lineUsers = this._getDefaultLineUsers();
        return [];
      }
      throw new Error(`Failed to load registered users: ${error.message}`);
    }
  }

  async saveRegisteredUsers(registeredUsers) {
    try {
      // Load current data
      let data;
      try {
        const fileData = await fs.readFile(this.dataPath, 'utf8');
        data = JSON.parse(fileData);
      } catch (error) {
        if (error.code === 'ENOENT') {
          // File doesn't exist, create new structure
          data = {
            products: [],
            statusHistory: [],
            config: this._getDefaultConfig()
          };
        } else {
          throw error;
        }
      }
      
      // Initialize lineUsers if not present
      if (!data.lineUsers) {
        data.lineUsers = this._getDefaultLineUsers();
      }
      
      // Update registered users
      data.lineUsers.registered = registeredUsers;
      this.lineUsers = data.lineUsers;
      
      // Ensure directory exists
      const dir = path.dirname(this.dataPath);
      await fs.mkdir(dir, { recursive: true });
      
      // Save updated data
      await fs.writeFile(this.dataPath, JSON.stringify(data, null, 2), 'utf8');
    } catch (error) {
      throw new Error(`Failed to save registered users: ${error.message}`);
    }
  }

  async loadPendingRegistrations() {
    try {
      const data = await fs.readFile(this.dataPath, 'utf8');
      const parsed = JSON.parse(data);
      
      if (parsed.lineUsers && parsed.lineUsers.pending) {
        this.lineUsers = parsed.lineUsers;
        return parsed.lineUsers.pending;
      } else {
        this.lineUsers = this._getDefaultLineUsers();
        return [];
      }
    } catch (error) {
      if (error.code === 'ENOENT') {
        this.lineUsers = this._getDefaultLineUsers();
        return [];
      }
      throw new Error(`Failed to load pending registrations: ${error.message}`);
    }
  }

  async savePendingRegistrations(pendingRegistrations) {
    try {
      // Load current data
      let data;
      try {
        const fileData = await fs.readFile(this.dataPath, 'utf8');
        data = JSON.parse(fileData);
      } catch (error) {
        if (error.code === 'ENOENT') {
          // File doesn't exist, create new structure
          data = {
            products: [],
            statusHistory: [],
            config: this._getDefaultConfig()
          };
        } else {
          throw error;
        }
      }
      
      // Initialize lineUsers if not present
      if (!data.lineUsers) {
        data.lineUsers = this._getDefaultLineUsers();
      }
      
      // Update pending registrations
      data.lineUsers.pending = pendingRegistrations;
      this.lineUsers = data.lineUsers;
      
      // Ensure directory exists
      const dir = path.dirname(this.dataPath);
      await fs.mkdir(dir, { recursive: true });
      
      // Save updated data
      await fs.writeFile(this.dataPath, JSON.stringify(data, null, 2), 'utf8');
    } catch (error) {
      throw new Error(`Failed to save pending registrations: ${error.message}`);
    }
  }
}

module.exports = StorageService;
