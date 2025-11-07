// API Base URL
const API_BASE = '/api';

// DOM Elements
let productUrlInput;
let addProductForm;
let productsTableBody;
let productCount;
let notificationArea;
let manualCheckBtn;
let checkIntervalInput;
let updateConfigBtn;
let notificationStatus;
let notificationStatusText;
let notRegisteredSection;
let registeredSection;
let registrationCodeInput;
let registerBtn;
let testNotificationBtn;
let unregisterBtn;

// State
let products = [];
let eventSource = null;
let isChecking = false;

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    initializeElements();
    initializeEventListeners();
    fetchProducts();
    fetchConfig();
    checkRegistrationStatus();
    connectSSE();
});

// Initialize DOM element references
function initializeElements() {
    productUrlInput = document.getElementById('productUrl');
    addProductForm = document.getElementById('addProductForm');
    productsTableBody = document.getElementById('productsTableBody');
    productCount = document.getElementById('productCount');
    notificationArea = document.getElementById('notificationArea');
    manualCheckBtn = document.getElementById('manualCheckBtn');
    checkIntervalInput = document.getElementById('checkInterval');
    updateConfigBtn = document.getElementById('updateConfigBtn');
    notificationStatus = document.getElementById('notificationStatus');
    notificationStatusText = document.getElementById('notificationStatusText');
    notRegisteredSection = document.getElementById('not-registered');
    registeredSection = document.getElementById('registered');
    registrationCodeInput = document.getElementById('registration-code');
    registerBtn = document.getElementById('register-btn');
    testNotificationBtn = document.getElementById('test-notification-btn');
    unregisterBtn = document.getElementById('unregister-btn');
}

// Initialize event listeners
function initializeEventListeners() {
    addProductForm.addEventListener('submit', handleAddProduct);
    manualCheckBtn.addEventListener('click', handleManualCheck);
    updateConfigBtn.addEventListener('click', handleUpdateConfig);
    registerBtn.addEventListener('click', handleRegister);
    testNotificationBtn.addEventListener('click', handleTestNotification);
    unregisterBtn.addEventListener('click', handleUnregister);
}

// API Client Functions
async function apiRequest(endpoint, options = {}) {
    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Request failed');
        }

        return await response.json();
    } catch (error) {
        console.error('API request failed:', error);
        throw error;
    }
}

async function fetchProducts() {
    try {
        const data = await apiRequest('/products');
        products = data.products || [];
        renderProducts();
        updateProductCount();
    } catch (error) {
        showNotification('Failed to load products: ' + error.message, 'error');
    }
}

async function addProduct(url) {
    try {
        const data = await apiRequest('/products', {
            method: 'POST',
            body: JSON.stringify({ url })
        });
        
        showNotification('Product added successfully', 'success');
        await fetchProducts();
        return data;
    } catch (error) {
        showNotification('Failed to add product: ' + error.message, 'error');
        throw error;
    }
}

async function removeProduct(url) {
    try {
        await apiRequest(`/products/${encodeURIComponent(url)}`, {
            method: 'DELETE'
        });
        
        showNotification('Product removed successfully', 'success');
        await fetchProducts();
    } catch (error) {
        showNotification('Failed to remove product: ' + error.message, 'error');
    }
}

async function triggerManualCheck() {
    try {
        isChecking = true;
        updateCheckingState();
        
        await apiRequest('/check', {
            method: 'POST'
        });
        
        showNotification('Manual check triggered', 'info');
    } catch (error) {
        showNotification('Failed to trigger check: ' + error.message, 'error');
    } finally {
        // isChecking will be set to false when checkComplete event is received
    }
}

async function fetchConfig() {
    try {
        const data = await apiRequest('/config');
        if (data.config && data.config.checkInterval) {
            checkIntervalInput.value = data.config.checkInterval;
        }
    } catch (error) {
        console.error('Failed to load config:', error);
    }
}

async function updateConfig(checkInterval) {
    try {
        await apiRequest('/config', {
            method: 'PUT',
            body: JSON.stringify({ checkInterval })
        });
        
        showNotification('Configuration updated successfully', 'success');
    } catch (error) {
        showNotification('Failed to update configuration: ' + error.message, 'error');
        throw error;
    }
}

// LINE Registration Functions
async function checkRegistrationStatus() {
    try {
        const data = await apiRequest('/line/status');
        
        if (data.registered) {
            updateRegistrationUI(true);
        } else {
            updateRegistrationUI(false);
        }
    } catch (error) {
        console.error('Failed to check registration status:', error);
        updateRegistrationUI(false);
    }
}

async function registerWithCode(code) {
    try {
        const data = await apiRequest('/line/register', {
            method: 'POST',
            body: JSON.stringify({ code })
        });
        
        showNotification('Successfully registered! You will now receive LINE notifications.', 'success');
        updateRegistrationUI(true);
        return data;
    } catch (error) {
        showNotification('Registration failed: ' + error.message, 'error');
        throw error;
    }
}

async function unregister() {
    try {
        await apiRequest('/line/unregister', {
            method: 'DELETE'
        });
        
        showNotification('Successfully unregistered from LINE notifications.', 'success');
        updateRegistrationUI(false);
    } catch (error) {
        showNotification('Failed to unregister: ' + error.message, 'error');
        throw error;
    }
}

async function sendTestNotification() {
    try {
        const data = await apiRequest('/notifications/test', {
            method: 'POST'
        });
        
        showNotification('Test notification sent successfully! Check your LINE app.', 'success');
        return data;
    } catch (error) {
        showNotification('Failed to send test notification: ' + error.message, 'error');
        throw error;
    }
}

function updateRegistrationUI(isRegistered) {
    if (isRegistered) {
        // Show registered section, hide not-registered section
        notRegisteredSection.style.display = 'none';
        registeredSection.style.display = 'block';
        
        // Update status indicator
        notificationStatus.classList.remove('status-not-configured');
        notificationStatus.classList.add('status-enabled');
        notificationStatusText.textContent = 'Registered';
    } else {
        // Show not-registered section, hide registered section
        notRegisteredSection.style.display = 'block';
        registeredSection.style.display = 'none';
        
        // Update status indicator
        notificationStatus.classList.remove('status-enabled');
        notificationStatus.classList.add('status-not-configured');
        notificationStatusText.textContent = 'Not Registered';
        
        // Clear registration code input
        if (registrationCodeInput) {
            registrationCodeInput.value = '';
        }
    }
}

// Event Handlers
async function handleAddProduct(event) {
    event.preventDefault();
    
    const url = productUrlInput.value.trim();
    
    // Validate URL
    if (!url) {
        showNotification('Please enter a URL', 'error');
        return;
    }
    
    if (!url.includes('toylaxy.com')) {
        showNotification('URL must be from toylaxy.com domain', 'error');
        return;
    }
    
    if (products.length >= 5) {
        showNotification('Maximum 5 products allowed. Remove a product first.', 'error');
        return;
    }
    
    try {
        await addProduct(url);
        productUrlInput.value = '';
    } catch (error) {
        // Error already shown in addProduct
    }
}

async function handleManualCheck() {
    if (isChecking) {
        return;
    }
    
    await triggerManualCheck();
}

async function handleUpdateConfig() {
    const interval = parseInt(checkIntervalInput.value);
    
    if (isNaN(interval) || interval < 30 || interval > 300) {
        showNotification('Check interval must be between 30 and 300 seconds', 'error');
        return;
    }
    
    try {
        await updateConfig(interval);
    } catch (error) {
        // Error already shown in updateConfig
    }
}

async function handleRegister() {
    const code = registrationCodeInput.value.trim().toUpperCase();
    
    // Validate code
    if (!code) {
        showNotification('Please enter a registration code', 'error');
        return;
    }
    
    if (code.length !== 6) {
        showNotification('Registration code must be 6 characters', 'error');
        return;
    }
    
    // Disable button during registration
    registerBtn.disabled = true;
    registerBtn.textContent = 'Registering...';
    
    try {
        await registerWithCode(code);
    } catch (error) {
        // Error already shown in registerWithCode
    } finally {
        registerBtn.disabled = false;
        registerBtn.textContent = 'Register';
    }
}

async function handleTestNotification() {
    // Disable button during test
    testNotificationBtn.disabled = true;
    testNotificationBtn.textContent = 'Sending...';
    
    try {
        await sendTestNotification();
    } catch (error) {
        // Error already shown in sendTestNotification
    } finally {
        testNotificationBtn.disabled = false;
        testNotificationBtn.textContent = 'Send Test Notification';
    }
}

async function handleUnregister() {
    if (!confirm('Are you sure you want to unregister from LINE notifications?')) {
        return;
    }
    
    // Disable button during unregistration
    unregisterBtn.disabled = true;
    unregisterBtn.textContent = 'Unregistering...';
    
    try {
        await unregister();
    } catch (error) {
        // Error already shown in unregister
    } finally {
        unregisterBtn.disabled = false;
        unregisterBtn.textContent = 'Unregister';
    }
}

function handleRemoveProduct(url) {
    if (confirm('Are you sure you want to remove this product from monitoring?')) {
        removeProduct(url);
    }
}

// Rendering Functions
function renderProducts() {
    if (products.length === 0) {
        productsTableBody.innerHTML = `
            <tr class="empty-state">
                <td colspan="4">No products being monitored. Add a product to get started.</td>
            </tr>
        `;
        return;
    }
    
    productsTableBody.innerHTML = products.map(product => `
        <tr data-url="${escapeHtml(product.url)}">
            <td>
                <a href="${escapeHtml(product.url)}" target="_blank" rel="noopener noreferrer">
                    ${escapeHtml(product.productName || 'Loading...')}
                </a>
            </td>
            <td>
                <span class="status-badge status-${product.status}">
                    ${formatStatus(product.status)}
                </span>
            </td>
            <td class="last-checked">
                ${formatTimestamp(product.lastChecked)}
            </td>
            <td>
                <button 
                    class="btn btn-danger btn-small" 
                    onclick="handleRemoveProduct('${escapeHtml(product.url)}')"
                >
                    Remove
                </button>
            </td>
        </tr>
    `).join('');
}

function updateProductCount() {
    productCount.textContent = products.length;
}

function updateCheckingState() {
    if (isChecking) {
        manualCheckBtn.disabled = true;
        manualCheckBtn.textContent = 'Checking...';
        
        // Add checking indicator to all products
        products.forEach(product => {
            const row = document.querySelector(`tr[data-url="${escapeHtml(product.url)}"]`);
            if (row) {
                const statusCell = row.querySelector('.status-badge');
                if (statusCell) {
                    statusCell.classList.add('checking');
                }
            }
        });
    } else {
        manualCheckBtn.disabled = false;
        manualCheckBtn.textContent = 'Check Now';
        
        // Remove checking indicator
        document.querySelectorAll('.status-badge').forEach(badge => {
            badge.classList.remove('checking');
        });
    }
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    notificationArea.appendChild(notification);
    
    // Trigger animation
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 5000);
}

// Server-Sent Events (SSE) Connection
function connectSSE() {
    if (eventSource) {
        eventSource.close();
    }
    
    eventSource = new EventSource(`${API_BASE}/events`);
    
    // Listen for all messages and route based on type
    eventSource.onmessage = (event) => {
        try {
            const message = JSON.parse(event.data);
            
            if (message.type === 'statusChange' && message.data) {
                handleStatusChange(message.data);
            } else if (message.type === 'checkComplete' && message.data) {
                handleCheckComplete(message.data);
            } else if (message.type === 'connected') {
                console.log('SSE connection established:', message.message);
            }
        } catch (error) {
            console.error('Failed to parse SSE message:', error);
        }
    };
    
    eventSource.onerror = (error) => {
        console.error('SSE connection error:', error);
        eventSource.close();
        
        // Attempt to reconnect after 5 seconds
        setTimeout(() => {
            console.log('Attempting to reconnect SSE...');
            connectSSE();
        }, 5000);
    };
    
    eventSource.onopen = () => {
        console.log('SSE connection opened');
    };
}

// SSE Event Handlers
function handleStatusChange(data) {
    const { url, productName, oldStatus, newStatus, timestamp } = data;
    
    // Update product in local state
    const product = products.find(p => p.url === url);
    if (product) {
        product.status = newStatus;
        product.lastChecked = timestamp;
        product.productName = productName;
        
        // Update UI
        updateProductRow(product);
    }
    
    // Show notification if product became available
    if (oldStatus === 'sold-out' && newStatus === 'available') {
        showNotification(
            `🎉 ${productName} is now available!`,
            'success'
        );
    }
}

function handleCheckComplete(data) {
    const { timestamp, productsChecked } = data;
    
    console.log(`Check complete at ${timestamp}, checked ${productsChecked} products`);
    
    // Refresh products list to get latest data
    fetchProducts();
    
    // Update checking state
    isChecking = false;
    updateCheckingState();
}

function updateProductRow(product) {
    const row = document.querySelector(`tr[data-url="${escapeHtml(product.url)}"]`);
    if (!row) return;
    
    // Update product name
    const nameCell = row.querySelector('td:first-child a');
    if (nameCell) {
        nameCell.textContent = product.productName || 'Loading...';
    }
    
    // Update status
    const statusCell = row.querySelector('.status-badge');
    if (statusCell) {
        statusCell.className = `status-badge status-${product.status}`;
        statusCell.textContent = formatStatus(product.status);
    }
    
    // Update last checked
    const lastCheckedCell = row.querySelector('.last-checked');
    if (lastCheckedCell) {
        lastCheckedCell.textContent = formatTimestamp(product.lastChecked);
    }
}

// Utility Functions
function formatStatus(status) {
    const statusMap = {
        'available': 'Available',
        'sold-out': 'Sold Out',
        'unknown': 'Unknown',
        'checking': 'Checking...'
    };
    return statusMap[status] || status;
}

function formatTimestamp(timestamp) {
    if (!timestamp) return 'Never';
    
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);
    
    if (diffSecs < 60) {
        return 'Just now';
    } else if (diffMins < 60) {
        return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
    } else if (diffHours < 24) {
        return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
    } else {
        return date.toLocaleString();
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (eventSource) {
        eventSource.close();
    }
});
