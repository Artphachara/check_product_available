# Deployment Guide - Render & LINE Webhook Setup

This guide will walk you through deploying the Product Availability Monitor to Render and setting up LINE webhook integration.

## Prerequisites

1. A GitHub account with your code repository
2. A Render account (sign up at https://render.com)
3. A LINE Developers account (https://developers.line.biz/)
4. A LINE Official Account (create at https://manager.line.biz/)

## Part 1: Set Up LINE Messaging API

### Step 1: Create a LINE Messaging API Channel

1. Go to [LINE Developers Console](https://developers.line.biz/console/)
2. Create a new provider or select an existing one
3. Click "Create a new channel" → Select "Messaging API"
4. Fill in the required information:
   - Channel name: "Product Availability"
   - Channel description: "Notifies users when products become available"
   - Category: Choose appropriate category
   - Subcategory: Choose appropriate subcategory
5. Agree to the terms and click "Create"

### Step 2: Configure Channel Settings

1. In your channel's "Messaging API" tab:
   - **Channel access token**: Click "Issue" to generate a long-lived token
   - Copy this token (you'll need it for Render)
   
2. In the "Basic settings" tab:
   - **Channel secret**: Copy this value (you'll need it for Render)

3. In the "Messaging API" tab, configure:
   - **Webhook URL**: Leave this blank for now (we'll set it after deploying to Render)
   - **Use webhook**: Enable this
   - **Auto-reply messages**: Disable
   - **Greeting messages**: Optional (you can customize or disable)

### Step 3: Get Your LINE Official Account QR Code

1. Go to [LINE Official Account Manager](https://manager.line.biz/)
2. Select your account
3. Go to "Home" → "Add friends" → Get your QR code
4. Users will scan this QR code to follow your Official Account

## Part 2: Deploy to Render

### Step 1: Prepare Your Repository

1. Make sure all your code is committed to GitHub:
```bash
git add .
git commit -m "Prepare for Render deployment"
git push origin main
```

2. Ensure your repository includes:
   - `render.yaml` (deployment configuration)
   - `package.json` with start script
   - All source code files

### Step 2: Create a New Web Service on Render

1. Log in to [Render Dashboard](https://dashboard.render.com/)
2. Click "New +" → "Web Service"
3. Connect your GitHub repository
4. Configure the service:
   - **Name**: `product-availability-monitor` (or your preferred name)
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: Select "Free" (or your preferred plan)

### Step 3: Set Environment Variables

In the Render dashboard, go to "Environment" and add these variables:

1. **LINE_CHANNEL_ACCESS_TOKEN**
   - Value: Paste the channel access token from LINE Developers Console
   
2. **LINE_CHANNEL_SECRET**
   - Value: Paste the channel secret from LINE Developers Console

3. **PORT** (automatically set by Render, no need to add manually)

Click "Save Changes"

### Step 4: Deploy

1. Click "Create Web Service"
2. Render will automatically deploy your application
3. Wait for the deployment to complete (check the logs)
4. Once deployed, you'll get a URL like: `https://product-availability-monitor.onrender.com`

## Part 3: Configure LINE Webhook

### Step 1: Set Webhook URL in LINE

1. Go back to [LINE Developers Console](https://developers.line.biz/console/)
2. Select your channel
3. Go to "Messaging API" tab
4. Set **Webhook URL** to: `https://your-render-app.onrender.com/webhook/line`
   - Replace `your-render-app` with your actual Render app name
5. Click "Update"
6. Click "Verify" to test the webhook connection
   - You should see a success message

### Step 2: Enable Webhook

1. In the same "Messaging API" tab:
   - Toggle "Use webhook" to **ON**
   - Make sure "Auto-reply messages" is **OFF** (to avoid duplicate messages)

## Part 4: Test the Integration

### Step 1: Add Your LINE Official Account

1. Open LINE app on your phone
2. Scan the QR code from LINE Official Account Manager
3. Add the Official Account as a friend

### Step 2: Test Registration Flow

1. Open your deployed web app: `https://your-render-app.onrender.com`
2. After following the Official Account, you should receive a welcome message with a 6-character registration code
3. Enter the registration code in the web app
4. You should see "Registration successful"

### Step 3: Test Product Monitoring

1. Add a product URL from toylaxy.com in the web app
2. Wait for the product to be checked
3. When a product becomes available, you should receive a LINE message notification

## Part 5: Monitoring and Troubleshooting

### View Logs on Render

1. Go to your Render dashboard
2. Select your web service
3. Click "Logs" to view real-time application logs

### Common Issues

#### Webhook Verification Fails
- Check that your webhook URL is correct: `https://your-app.onrender.com/webhook/line`
- Verify that LINE_CHANNEL_SECRET environment variable is set correctly
- Check Render logs for error messages

#### Not Receiving LINE Messages
- Verify LINE_CHANNEL_ACCESS_TOKEN is set correctly
- Check that you've followed the Official Account
- Verify webhook is enabled in LINE Developers Console
- Check Render logs for LINE API errors

#### Registration Code Not Working
- Codes expire after 10 minutes
- Make sure you're using the most recent code
- Check that the code is exactly 6 characters (uppercase letters and numbers)

### Webhook Event Testing

You can test webhook events manually using curl:

```bash
# Test webhook signature verification
curl -X POST https://your-app.onrender.com/webhook/line \
  -H "Content-Type: application/json" \
  -H "x-line-signature: test-signature" \
  -d '{"events":[]}'
```

## Part 6: Production Considerations

### Data Persistence

Render's free tier uses ephemeral storage, meaning your data will be lost when the service restarts. For production:

1. Consider upgrading to a paid plan with persistent disk
2. Or use an external database (PostgreSQL, MongoDB, etc.)
3. Or use cloud storage (AWS S3, Google Cloud Storage)

### Monitoring Interval

The default check interval is 60 seconds. For production:
- Adjust based on your needs and Render plan limits
- Consider rate limiting to avoid overwhelming the target website
- Monitor your application's resource usage

### Security

1. Keep your LINE credentials secure (never commit them to Git)
2. Use Render's environment variables for sensitive data
3. Consider adding authentication to your web interface
4. Monitor webhook requests for suspicious activity

### Scaling

If you need to monitor many products:
1. Consider upgrading your Render plan
2. Implement job queues for better performance
3. Add caching to reduce redundant checks
4. Consider using a dedicated worker service

## Support

For issues:
- **Render**: https://render.com/docs
- **LINE Developers**: https://developers.line.biz/en/docs/
- **Application Issues**: Check the logs in Render dashboard

## Quick Reference

### Important URLs
- Render Dashboard: https://dashboard.render.com/
- LINE Developers Console: https://developers.line.biz/console/
- LINE Official Account Manager: https://manager.line.biz/
- Your App: `https://your-render-app.onrender.com`
- Webhook Endpoint: `https://your-render-app.onrender.com/webhook/line`

### Environment Variables
- `LINE_CHANNEL_ACCESS_TOKEN`: Your LINE channel access token
- `LINE_CHANNEL_SECRET`: Your LINE channel secret
- `PORT`: Automatically set by Render

### Key Files
- `src/index.js`: Application entry point
- `src/server.js`: Web server and API endpoints
- `src/webhookHandler.js`: LINE webhook event handler
- `src/lineMessaging.js`: LINE Messaging API client
- `render.yaml`: Render deployment configuration
