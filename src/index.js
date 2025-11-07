const fs = require('fs');
const path = require('path');
const WebServer = require('./server');
const StorageService = require('./storage');
const LineMessagingClient = require('./lineMessaging');
const RegistrationService = require('./registrationService');
const WebhookHandler = require('./webhookHandler');

/**
 * Main application entry point
 * Initializes and starts the Product Availability Monitor
 */

// Load configuration
const configPath = path.join(__dirname, '../config.json');
let config = {
  checkInterval: 60,
  port: process.env.PORT || 3000,
  maxProducts: 5,
  dataFile: './data/products.json'
};

try {
  const configData = fs.readFileSync(configPath, 'utf8');
  config = { ...config, ...JSON.parse(configData) };
  console.log('Configuration loaded from config.json');
} catch (error) {
  console.log('Using default configuration (config.json not found or invalid)');
}

// Override with environment variables if present
if (process.env.PORT) {
  config.port = parseInt(process.env.PORT, 10);
}

// Display startup configuration
console.log('\n===========================================');
console.log('Product Availability Monitor');
console.log('===========================================');
console.log(`Port: ${config.port}`);
console.log(`Check Interval: ${config.checkInterval} seconds`);
console.log(`Max Products: ${config.maxProducts}`);
console.log(`Data File: ${config.dataFile}`);
console.log('===========================================\n');

// Initialize LINE Messaging components
async function initializeLINEComponents() {
  try {
    // Initialize storage service to load LINE configuration
    const storageService = new StorageService(config.dataFile);
    const lineConfig = await storageService.loadLineMessagingConfig();
    
    // Check for environment variables first (for production deployment)
    const channelAccessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN || (lineConfig && lineConfig.channelAccessToken);
    const channelSecret = process.env.LINE_CHANNEL_SECRET || (lineConfig && lineConfig.channelSecret);
    
    // Initialize LINE Messaging Client if credentials are configured
    let lineMessagingClient = null;
    if (channelAccessToken) {
      lineMessagingClient = new LineMessagingClient(channelAccessToken);
      console.log('✓ LINE Messaging Client initialized');
    } else {
      console.log('⚠ LINE Messaging API not configured (credentials missing)');
    }
    
    // Initialize Registration Service
    const registrationService = new RegistrationService(storageService);
    console.log('✓ Registration Service initialized');
    
    // Initialize Webhook Handler if channel secret is configured
    let webhookHandler = null;
    if (channelSecret && lineMessagingClient && registrationService) {
      webhookHandler = new WebhookHandler(
        channelSecret,
        registrationService,
        lineMessagingClient
      );
      console.log('✓ Webhook Handler initialized');
    } else {
      console.log('⚠ Webhook Handler not initialized (credentials missing)');
    }
    
    return {
      lineMessagingClient,
      registrationService,
      webhookHandler
    };
  } catch (error) {
    console.error('Error initializing LINE components:', error.message);
    return {
      lineMessagingClient: null,
      registrationService: null,
      webhookHandler: null
    };
  }
}

// Initialize LINE components and web server
let webServer;
let cleanupInterval;

// Start the application
async function start() {
  try {
    // Initialize LINE Messaging components
    const { lineMessagingClient, registrationService, webhookHandler } = await initializeLINEComponents();
    
    // Initialize web server with LINE components
    webServer = new WebServer({
      ...config,
      lineMessagingClient,
      registrationService,
      webhookHandler
    });
    
    // Get monitor service instance
    const monitorService = webServer.getMonitorService();
    
    // Start Express server
    await webServer.start();
    
    // Start monitoring service with configured interval
    monitorService.start(config.checkInterval);
    
    // Set up periodic cleanup of expired registration codes (every 5 minutes)
    if (registrationService) {
      cleanupInterval = setInterval(() => {
        try {
          registrationService.cleanupExpiredCodes();
          console.log('✓ Cleaned up expired registration codes');
        } catch (error) {
          console.error('Error cleaning up expired codes:', error.message);
        }
      }, 5 * 60 * 1000); // 5 minutes in milliseconds
      console.log('✓ Registration code cleanup scheduled (every 5 minutes)');
    }
    
    console.log('\n✓ Application started successfully');
    console.log(`✓ Web interface available at http://localhost:${config.port}`);
    console.log(`✓ Monitoring active with ${config.checkInterval}s interval\n`);
    
  } catch (error) {
    console.error('Failed to start application:', error.message);
    process.exit(1);
  }
}

// Graceful shutdown handling
async function shutdown(signal) {
  console.log(`\n${signal} received. Shutting down gracefully...`);
  
  try {
    // Clear cleanup interval
    if (cleanupInterval) {
      clearInterval(cleanupInterval);
      console.log('Stopped registration code cleanup');
    }
    
    // Stop monitoring service
    if (webServer) {
      const monitorService = webServer.getMonitorService();
      console.log('Stopping monitor service...');
      monitorService.stop();
      
      // Stop web server
      console.log('Stopping web server...');
      await webServer.stop();
    }
    
    console.log('✓ Application shut down successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error during shutdown:', error.message);
    process.exit(1);
  }
}

// Register shutdown handlers
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  shutdown('UNCAUGHT_EXCEPTION');
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  shutdown('UNHANDLED_REJECTION');
});

// Start the application
start();
