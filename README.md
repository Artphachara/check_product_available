# Product Availability Monitor

A web-based application that monitors product availability on the Toylaxy e-commerce website. Get real-time notifications when out-of-stock products become available again.

## Features

- 📦 Monitor up to 5 products simultaneously
- 🔄 Automatic periodic availability checks (configurable 30-300 seconds)
- 🔔 Real-time notifications via Server-Sent Events (SSE)
- 📱 LINE push notifications when products become available
- 🎯 Manual check trigger
- 📊 Status history tracking
- 🌐 Clean web interface

## Prerequisites

- Node.js (v14 or higher)
- npm (comes with Node.js)

## Installation

1. Clone or download this repository

2. Install dependencies:
```bash
npm install
```

## Quick Start Guide

Want to get started quickly? Follow these steps:

1. **Install and start the application:**
   ```bash
   npm install
   npm start
   ```

2. **Set up ngrok (for LINE notifications):**
   ```bash
   ngrok http 3000
   ```
   Copy the HTTPS URL (e.g., `https://abc123.ngrok.io`)

3. **Create LINE Official Account:**
   - Visit [LINE Developers Console](https://developers.line.biz/console/)
   - Create a Messaging API channel
   - Get your Channel Access Token and Channel Secret

4. **Configure webhook:**
   - In LINE Developers Console, set webhook URL to: `https://abc123.ngrok.io/webhook/line`
   - Enable "Use webhook"

5. **Configure the application:**
   - Open `http://localhost:3000`
   - Enter your LINE credentials in the Notifications section

6. **Register your LINE account:**
   - Add the Official Account on LINE (scan QR code from console)
   - Copy the registration code from the LINE message
   - Enter the code in the web interface

7. **Add products and start monitoring!**

For detailed instructions, see the sections below.

## Usage

### Starting the Application

Run the application with:
```bash
npm start
```

The server will start on `http://localhost:3000`

### Using the Web Interface

1. Open your browser and navigate to `http://localhost:3000`

2. **Add a Product:**
   - Paste a Toylaxy product URL in the input field
   - Click "Add Product"
   - The product will be added to your monitoring list

3. **Monitor Products:**
   - View all monitored products in the list
   - See current status: Available, Out of Stock, or Unknown
   - Check when each product was last checked

4. **Manual Check:**
   - Click "Check Now" to immediately check all products
   - Useful when you want instant updates

5. **Configure Check Interval:**
   - Click the settings icon (⚙️)
   - Adjust the check interval (30-300 seconds)
   - Click "Save Settings"

6. **Remove Products:**
   - Click the "Remove" button next to any product
   - Product will be removed from monitoring

7. **Configure LINE Notifications:**
   - Scroll to the "Notifications" section
   - Configure LINE Messaging API credentials (see LINE Notifications section below)
   - Add the Official Account on LINE
   - Enter your registration code
   - Click "Send Test Notification" to verify setup

### Real-Time Notifications

The application uses Server-Sent Events (SSE) to push real-time updates:
- Status changes are displayed immediately
- Toast notifications appear when products become available
- No page refresh needed

### LINE Notifications

Get instant push notifications on your LINE account when products become available!

> **Note:** This application uses LINE Messaging API (not LINE Notify). LINE Notify service ended on March 31, 2025. The Messaging API provides more features and better integration through Official Accounts.

#### Setting Up LINE Messaging API

The application uses LINE Messaging API through an Official Account. Follow these steps to set up:

##### 1. Create a LINE Official Account

1. Visit [LINE Official Account Manager](https://manager.line.biz/)
2. Log in with your LINE account
3. Click "Create" to create a new Official Account
4. Fill in the required information:
   - Account name (e.g., "Product Monitor")
   - Category (select appropriate category)
   - Description (optional)
5. Complete the creation process

##### 2. Create a LINE Messaging API Channel

1. Visit [LINE Developers Console](https://developers.line.biz/console/)
2. Log in with the same LINE account
3. Create a new provider (if you don't have one):
   - Click "Create a new provider"
   - Enter a provider name
4. Create a Messaging API channel:
   - Click "Create a new channel"
   - Select "Messaging API"
   - Fill in the required information:
     - Channel name: "Product Monitor"
     - Channel description: "Product availability notifications"
     - Category and subcategory
   - Agree to the terms and create

##### 3. Get Your Credentials

1. In the LINE Developers Console, go to your channel
2. Go to the "Basic settings" tab:
   - Copy your **Channel Secret**
3. Go to the "Messaging API" tab:
   - Scroll down to "Channel access token"
   - Click "Issue" to generate a long-lived token
   - Copy your **Channel Access Token**
   - **Important:** Save both credentials securely!

##### 4. Configure Webhook (Required for Registration)

**For Production (with public HTTPS URL):**
1. In the "Messaging API" tab, find "Webhook settings"
2. Set Webhook URL to: `https://your-domain.com/webhook/line`
3. Enable "Use webhook"
4. Verify the webhook (should return 200 OK)

**For Local Development (using ngrok):**
1. Install ngrok: [https://ngrok.com/download](https://ngrok.com/download)
2. Start your application: `npm start`
3. In a new terminal, run: `ngrok http 3000`
4. Copy the HTTPS URL (e.g., `https://abc123.ngrok.io`)
5. In LINE Developers Console, set Webhook URL to: `https://abc123.ngrok.io/webhook/line`
6. Enable "Use webhook"
7. **Note:** ngrok URLs change each time you restart, so update the webhook URL accordingly

##### 5. Configure in the Application

1. Open the web interface at `http://localhost:3000`
2. Scroll to the "Notifications" section
3. Click "Configure LINE Messaging API"
4. Enter your credentials:
   - **Channel Access Token:** (from step 3)
   - **Channel Secret:** (from step 3)
5. Click "Save Settings"

##### 6. Register Your LINE Account

1. Add the Official Account as a friend on LINE:
   - Find your Official Account using the QR code or ID in LINE Developers Console
   - Or use the link: `https://line.me/R/ti/p/@YOUR_OA_ID`
2. You'll receive a welcome message with a **6-character registration code**
3. In the web interface, enter the registration code in the "Registration Code" field
4. Click "Register"
5. You should see "✅ LINE notifications are active"

##### 7. Test Your Setup

1. Click "Send Test Notification" in the web interface
2. You should receive a test message on LINE
3. If successful, you're all set!

#### Registration Flow

```
1. User adds Official Account on LINE
   ↓
2. System sends welcome message with registration code (e.g., "ABC123")
   ↓
3. User enters code in web interface
   ↓
4. System links browser session to LINE User ID
   ↓
5. User receives notifications when products become available
```

**Important Notes:**
- Registration codes expire after 10 minutes
- If code expires, unfollow and re-add the Official Account to get a new code
- Each browser session needs to be registered separately
- Unfollowing the Official Account will automatically unregister you

#### Notification Format

When a product becomes available, you'll receive a LINE message like this:

```
🎉 Product Available!

[Product Name]

🔗 Buy now: https://toylaxy.com/product-url

⏰ Detected at: 2025-11-07 10:30:45
```

#### Welcome Message Format

When you add the Official Account, you'll receive:

```
Welcome to Product Availability Monitor! 🎉

To link your LINE account, enter this code in the web app:

ABC123

This code expires in 10 minutes.

Visit: http://localhost:3000
```

#### Test Notification Format

```
✅ Test Notification

Your LINE notifications are working correctly!

You'll receive messages here when monitored products become available.
```

#### Security and Privacy

- **Webhook Signature Verification:** All webhook requests from LINE are verified using HMAC-SHA256 to ensure authenticity
- **Credential Storage:** Channel Access Token and Channel Secret are stored locally in `data/products.json`
- **Session-Based Registration:** User registration is tied to browser sessions using secure cookies
- **Code Expiration:** Registration codes automatically expire after 10 minutes
- **HTTPS Required:** LINE webhooks require HTTPS for security (use ngrok for local development)
- **No Message Storage:** The application does not store message content or conversation history
- **User Privacy:** LINE User IDs are only stored for registered users and removed upon unfollow

#### Webhook Requirements

The LINE Messaging API requires a publicly accessible HTTPS endpoint to receive webhook events. This is necessary for the registration flow to work.

**Production Environment:**
- Deploy your application to a server with a public domain
- Ensure HTTPS is properly configured (use Let's Encrypt for free SSL certificates)
- Set webhook URL to: `https://your-domain.com/webhook/line`

**Local Development:**
- Use ngrok to create a secure tunnel to your localhost
- Install ngrok: [https://ngrok.com/download](https://ngrok.com/download)
- Run: `ngrok http 3000`
- Use the provided HTTPS URL in LINE Developers Console
- **Important:** Free ngrok URLs change on restart, so update webhook URL accordingly

**Alternative Tunneling Tools:**
- [localtunnel](https://localtunnel.github.io/www/)
- [serveo](https://serveo.net/)
- [Cloudflare Tunnel](https://www.cloudflare.com/products/tunnel/)

#### Differences from LINE Notify

| Feature | LINE Notify (Deprecated) | LINE Messaging API |
|---------|-------------------------|-------------------|
| **Setup Complexity** | Simple (just a token) | Moderate (Official Account + credentials) |
| **User Registration** | Token-based | Follow Official Account + registration code |
| **Webhook Required** | No | Yes (HTTPS required) |
| **Message Types** | Text + images | Rich messages, templates, quick replies |
| **Rate Limits** | 1000 calls/hour | More generous limits |
| **Two-Way Communication** | No | Yes (can receive user messages) |
| **Service Status** | Ended March 31, 2025 | Active and supported |
| **Cost** | Free | Free (with usage limits) |

## API Endpoints

### Products

**Get all products:**
```http
GET /api/products
```

**Add a product:**
```http
POST /api/products
Content-Type: application/json

{
  "url": "https://toylaxy.com/product-url"
}
```

**Remove a product:**
```http
DELETE /api/products/:url
```

### Monitoring

**Trigger manual check:**
```http
POST /api/check
```

### Configuration

**Get configuration:**
```http
GET /api/config
```

**Update configuration:**
```http
PUT /api/config
Content-Type: application/json

{
  "checkInterval": 60
}
```

### Notifications

**Get notification configuration:**
```http
GET /api/notifications/config
```

Response:
```json
{
  "enabled": true,
  "channelAccessToken": "configured",
  "channelSecret": "configured"
}
```

**Update notification configuration:**
```http
PUT /api/notifications/config
Content-Type: application/json

{
  "enabled": true,
  "channelAccessToken": "your-channel-access-token",
  "channelSecret": "your-channel-secret"
}
```

Response:
```json
{
  "success": true,
  "message": "LINE Messaging API settings updated successfully"
}
```

**Send test notification:**
```http
POST /api/notifications/test
```

Response (success):
```json
{
  "success": true,
  "message": "Test notification sent successfully"
}
```

Response (not registered):
```json
{
  "success": false,
  "message": "User is not registered. Please register first."
}
```

Response (credentials not configured):
```json
{
  "success": false,
  "message": "LINE Messaging API credentials are not configured"
}
```

### LINE Registration

**Check registration status:**
```http
GET /api/line/status
```

Response (registered):
```json
{
  "registered": true,
  "userId": "U1234567890abcdef"
}
```

Response (not registered):
```json
{
  "registered": false
}
```

**Register with code:**
```http
POST /api/line/register
Content-Type: application/json

{
  "code": "ABC123"
}
```

Response (success):
```json
{
  "success": true,
  "message": "Successfully registered for LINE notifications"
}
```

Response (invalid code):
```json
{
  "success": false,
  "message": "Invalid or expired registration code"
}
```

**Unregister:**
```http
DELETE /api/line/unregister
```

Response:
```json
{
  "success": true,
  "message": "Successfully unregistered from LINE notifications"
}
```

### LINE Webhook

**Webhook endpoint (called by LINE platform):**
```http
POST /webhook/line
Content-Type: application/json
X-Line-Signature: <signature>

{
  "events": [
    {
      "type": "follow",
      "source": {
        "userId": "U1234567890abcdef"
      }
    }
  ]
}
```

Response:
```http
200 OK
```

**Note:** This endpoint is called automatically by LINE platform when users follow/unfollow your Official Account. It requires valid signature verification.

### Real-Time Events

**Subscribe to SSE events:**
```http
GET /api/events
Accept: text/event-stream
```

Event types:
- `connected` - Initial connection established
- `statusChange` - Product status changed
- `checkComplete` - Check cycle completed
- `error` - Error occurred

## Testing

Run the integration test suite:
```bash
npm test
```

The test suite includes:
- API endpoint tests
- Product add/remove flows
- Configuration updates
- SSE connection and event delivery
- Error handling

## Project Structure

```
product-availability-monitor/
├── src/
│   ├── index.js               # Application entry point
│   ├── server.js              # Express web server
│   ├── monitor.js             # Monitoring service
│   ├── scraper.js             # Web scraping service
│   ├── storage.js             # Data persistence
│   ├── lineMessaging.js       # LINE Messaging API client
│   ├── webhookHandler.js      # LINE webhook event handler
│   ├── registrationService.js # User registration management
│   └── server.test.js         # Integration tests
├── public/
│   ├── index.html        # Web interface
│   ├── app.js            # Frontend JavaScript
│   └── styles.css        # Styling
├── data/
│   └── products.json     # Stored products and config (auto-created)
└── package.json          # Dependencies and scripts
```

## How It Works

1. **Scraping:** The application fetches product pages from Toylaxy and analyzes the HTML to determine availability status

2. **Monitoring:** A cron job runs at configured intervals to check all monitored products

3. **Detection:** The scraper looks for keywords like "Add to Cart", "Out of Stock", etc. to determine availability

4. **Notifications:** When status changes are detected, events are broadcast to all connected clients via SSE

5. **Storage:** Product data and status history are persisted to a JSON file

## Configuration

### Default Settings

- **Port:** 3000
- **Check Interval:** 60 seconds (configurable 30-300 seconds)
- **Max Products:** 5
- **Data File:** `./data/products.json`
- **Registration Code Length:** 6 characters
- **Registration Code Expiry:** 10 minutes
- **Code Cleanup Interval:** 5 minutes

### Environment Variables (Optional)

You can configure the application using environment variables:

```bash
# Server configuration
PORT=3000

# LINE Messaging API (can also be set via web interface)
LINE_CHANNEL_ACCESS_TOKEN=your-token-here
LINE_CHANNEL_SECRET=your-secret-here

# Application settings
CHECK_INTERVAL=60
MAX_PRODUCTS=5
DATA_FILE=./data/products.json
```

### Configuration via Web Interface

Most settings can be configured through the web interface:
- Check interval (30-300 seconds)
- LINE Messaging API credentials
- Enable/disable notifications

### Configuration via API

You can also configure settings programmatically using the API endpoints (see API Endpoints section).

## Limitations

- Only works with Toylaxy.com domain
- Maximum 5 products can be monitored simultaneously
- Check interval must be between 30-300 seconds
- Requires active browser connection for real-time web notifications
- LINE Messaging API requires HTTPS webhook (use ngrok for local development)
- Registration codes expire after 10 minutes
- Each browser session must be registered separately
- LINE credentials are stored in plain text in `data/products.json` (suitable for local use)
- Users must manually add the Official Account on LINE to receive notifications

## Troubleshooting

### General Issues

**Products showing as "Unknown":**
- The product page structure might have changed
- Network connectivity issues
- Invalid product URL

**No real-time updates:**
- Check browser console for SSE connection errors
- Ensure JavaScript is enabled
- Try refreshing the page

**Server won't start:**
- Port 3000 might be in use - check for other running applications
- Ensure all dependencies are installed (`npm install`)

### LINE Messaging API Issues

**Registration code not received:**
- Verify you added the correct Official Account
- Check that webhook is properly configured and enabled
- Ensure webhook URL is accessible (use ngrok for local development)
- Check server logs for webhook errors
- Verify Channel Secret is correct in the configuration

**"Invalid or expired registration code" error:**
- Registration codes expire after 10 minutes
- Unfollow and re-add the Official Account to get a new code
- Ensure you're entering the code exactly as shown (case-sensitive)
- Check that the code hasn't already been used

**Test notification not working:**
- Verify you're registered (check registration status in UI)
- Ensure Channel Access Token is correct
- Check that you haven't blocked the Official Account on LINE
- Check server logs for LINE API error messages
- Verify the Official Account is not suspended

**Webhook signature verification failed (401 error):**
- Verify Channel Secret is correct in the configuration
- Check that the webhook request is coming from LINE platform
- Ensure the request body is not modified before verification
- Check server logs for detailed error messages

**Not receiving product availability notifications:**
- Verify you're registered and status shows as active
- Check that LINE Messaging API credentials are configured
- Ensure monitoring is running (check interval is set)
- Verify products are actually changing status
- Check server logs for notification sending errors
- Confirm you haven't unfollowed the Official Account

**ngrok issues (local development):**
- Ensure ngrok is installed and running: `ngrok http 3000`
- Update webhook URL in LINE Developers Console when ngrok restarts
- Use the HTTPS URL provided by ngrok (not HTTP)
- Free ngrok URLs change on restart - update webhook URL accordingly
- Consider using ngrok's paid plan for persistent URLs

**Webhook not receiving events:**
- Verify webhook URL is set correctly in LINE Developers Console
- Ensure "Use webhook" is enabled
- Check that webhook URL is accessible from the internet (test with curl)
- Verify HTTPS is working (LINE requires HTTPS)
- Check server logs for incoming webhook requests
- Use LINE's webhook verification tool in the console

**Multiple users/sessions:**
- Each browser session needs separate registration
- Registration is tied to session cookies
- Clearing cookies will require re-registration
- Multiple users can register with the same Official Account

**Credentials not saving:**
- Check file permissions on `data/products.json`
- Ensure the `data` directory exists
- Check server logs for storage errors
- Verify JSON format is valid

**LINE API rate limits:**
- LINE Messaging API has generous rate limits for push messages
- If you hit rate limits, check for infinite loops or excessive sending
- Monitor server logs for rate limit errors
- Consider implementing exponential backoff for retries

### Debug Tips

1. **Check server logs:** Most issues will show detailed error messages in the console
2. **Test webhook locally:** Use tools like curl or Postman to test the webhook endpoint
3. **Verify credentials:** Double-check Channel Access Token and Channel Secret
4. **Test LINE API directly:** Use LINE's API documentation to test credentials independently
5. **Check LINE Developers Console:** Review webhook logs and channel status
6. **Monitor ngrok:** Watch ngrok console for incoming webhook requests
7. **Browser console:** Check for JavaScript errors in the browser console
8. **Network tab:** Use browser DevTools to inspect API requests and responses

## Example Product URLs

Valid Toylaxy URLs:
- `https://toylaxy.com/product-name`
- `https://www.toylaxy.com/product-name`

Invalid URLs (will be rejected):
- `https://example.com/product` (wrong domain)
- `not-a-url` (invalid format)

## Deployment Guide

### Quick Deploy to Render (Recommended)

The easiest way to deploy this application is using Render, a modern cloud platform with free tier support.

**📋 See [DEPLOYMENT.md](DEPLOYMENT.md) for complete step-by-step instructions**

**Quick Steps:**

1. **Push code to GitHub**
   ```bash
   git add .
   git commit -m "Ready for deployment"
   git push origin main
   ```

2. **Deploy to Render**
   - Sign up at [render.com](https://render.com)
   - Connect your GitHub repository
   - Create a new Web Service
   - Render will auto-detect settings from `render.yaml`

3. **Set Environment Variables in Render**
   - `LINE_CHANNEL_ACCESS_TOKEN`: Your LINE channel access token
   - `LINE_CHANNEL_SECRET`: Your LINE channel secret

4. **Configure LINE Webhook**
   - Get your Render app URL: `https://your-app.onrender.com`
   - Set webhook in LINE Developers Console: `https://your-app.onrender.com/webhook/line`
   - Enable webhook and verify

5. **Test the Integration**
   - Add the Official Account on LINE
   - Receive registration code
   - Register in the web app
   - Add products and receive notifications!

**📝 Use [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md) to track your progress**

### Other Deployment Options

#### Option 1: Heroku

1. Create a Heroku account and install Heroku CLI
2. Create a new Heroku app:
   ```bash
   heroku create your-app-name
   ```
3. Set environment variables:
   ```bash
   heroku config:set LINE_CHANNEL_ACCESS_TOKEN=your-token
   heroku config:set LINE_CHANNEL_SECRET=your-secret
   ```
4. Deploy:
   ```bash
   git push heroku main
   ```
5. Set webhook URL in LINE Developers Console:
   ```
   https://your-app-name.herokuapp.com/webhook/line
   ```

#### Option 2: DigitalOcean / AWS / VPS

1. Set up a server with Node.js installed
2. Clone your repository
3. Install dependencies: `npm install`
4. Set environment variables in `.env` or export them
5. Set up a process manager (PM2):
   ```bash
   npm install -g pm2
   pm2 start src/index.js --name product-monitor
   pm2 save
   pm2 startup
   ```
6. Configure nginx as reverse proxy with SSL (Let's Encrypt)
7. Set webhook URL to your domain: `https://your-domain.com/webhook/line`

#### Option 3: Docker

1. Create a `Dockerfile`:
   ```dockerfile
   FROM node:18-alpine
   WORKDIR /app
   COPY package*.json ./
   RUN npm install --production
   COPY . .
   EXPOSE 3000
   CMD ["node", "src/index.js"]
   ```
2. Build and run:
   ```bash
   docker build -t product-monitor .
   docker run -p 3000:3000 \
     -e LINE_CHANNEL_ACCESS_TOKEN=your-token \
     -e LINE_CHANNEL_SECRET=your-secret \
     -v $(pwd)/data:/app/data \
     product-monitor
   ```

### SSL/HTTPS Setup

LINE webhooks require HTTPS. Options:
- **Render:** Automatic HTTPS (included)
- **Heroku:** Automatic HTTPS (included)
- **Let's Encrypt:** Free SSL certificates (for VPS)
- **Cloudflare:** Free SSL with CDN
- **Cloud Provider SSL:** AWS Certificate Manager, etc.

### Environment Variables

The application supports these environment variables:

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `PORT` | Server port | No | 3000 |
| `LINE_CHANNEL_ACCESS_TOKEN` | LINE channel access token | Yes* | - |
| `LINE_CHANNEL_SECRET` | LINE channel secret | Yes* | - |
| `CHECK_INTERVAL` | Check interval in seconds | No | 60 |
| `MAX_PRODUCTS` | Maximum products to monitor | No | 5 |
| `DATA_FILE` | Path to data file | No | ./data/products.json |

*Required for LINE notifications to work

### Post-Deployment Checklist

- [ ] Application is running and accessible via HTTPS
- [ ] Environment variables are set correctly
- [ ] Webhook URL is configured in LINE Developers Console
- [ ] Webhook verification passes (200 OK response)
- [ ] Data directory has proper write permissions
- [ ] Test registration flow works end-to-end
- [ ] Test product monitoring and notifications
- [ ] Set up monitoring/logging (optional but recommended)
- [ ] Share LINE Official Account QR code with users

### Production Considerations

**Data Persistence:**
- Render's free tier uses ephemeral storage
- Consider upgrading to a paid plan with persistent disk
- Or use external database/storage for production

**Monitoring:**
- Set up application monitoring (e.g., Sentry, LogRocket)
- Monitor webhook delivery in LINE Developers Console
- Set up uptime monitoring (e.g., UptimeRobot)

**Scaling:**
- Adjust check interval based on load
- Consider rate limiting for API endpoints
- Monitor resource usage and upgrade plan if needed

**Security:**
- Never commit credentials to Git
- Use environment variables for sensitive data
- Regularly rotate LINE credentials
- Monitor webhook requests for suspicious activity

## Frequently Asked Questions

**Q: Do I need to keep the application running to receive notifications?**
A: Yes, the application must be running to monitor products and send notifications. Consider deploying it to a server or cloud platform for 24/7 monitoring.

**Q: Can multiple people use the same Official Account?**
A: Yes! Multiple users can add the same Official Account and register independently. Each user will receive their own notifications.

**Q: What happens if I close my browser?**
A: Real-time web notifications will stop, but LINE notifications will continue as long as the server is running and you remain registered.

**Q: How do I deploy this to a production server?**
A: Deploy to any Node.js hosting platform (Heroku, DigitalOcean, AWS, etc.). Ensure you have a public domain with HTTPS configured for the webhook endpoint.

**Q: Can I use this without LINE notifications?**
A: Yes! The application works perfectly fine with just the web interface and real-time SSE notifications. LINE notifications are optional.

**Q: Why do I need ngrok for local development?**
A: LINE webhooks require HTTPS and a publicly accessible URL. ngrok creates a secure tunnel from the internet to your localhost, allowing LINE to send webhook events to your local development environment.

**Q: Is my LINE data secure?**
A: Yes. The application only stores your LINE User ID locally. All webhook requests are verified using cryptographic signatures. No message content or personal information is stored.

**Q: Can I monitor products from other websites?**
A: Currently, the application only supports Toylaxy.com. You would need to modify the scraper logic to support other websites.

**Q: What's the difference between this and LINE Notify?**
A: LINE Notify was a simpler service that ended on March 31, 2025. LINE Messaging API (used here) is more powerful, supports two-way communication, and is the official replacement.

**Q: Do registration codes expire?**
A: Yes, registration codes expire after 10 minutes for security. If your code expires, simply unfollow and re-add the Official Account to get a new code.

**Q: Can I use the same registration code on multiple devices?**
A: No, each registration code can only be used once. Each browser/device needs its own registration code.

**Q: How much does LINE Messaging API cost?**
A: LINE Messaging API is free for basic usage with generous rate limits. For high-volume usage, check LINE's pricing documentation.

## License

ISC

## Support

For issues or questions, please check the troubleshooting section or review the code documentation in the source files.
