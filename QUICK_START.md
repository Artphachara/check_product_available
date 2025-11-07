# Quick Start Guide - Deploy to Render in 15 Minutes

This guide will get your Product Availability Monitor deployed and running with LINE notifications in about 15 minutes.

## Prerequisites

- [ ] GitHub account
- [ ] Render account (sign up at https://render.com - free tier available)
- [ ] LINE account

## Step 1: Get LINE Credentials (5 minutes)

### 1.1 Create LINE Messaging API Channel

1. Go to [LINE Developers Console](https://developers.line.biz/console/)
2. Log in with your LINE account
3. Create a provider (if you don't have one)
4. Click "Create a new channel" → Select "Messaging API"
5. Fill in:
   - Channel name: "Product Monitor"
   - Description: "Product availability notifications"
   - Category: Any appropriate category
6. Click "Create"

### 1.2 Get Your Credentials

1. Go to "Basic settings" tab → Copy **Channel Secret**
2. Go to "Messaging API" tab → Click "Issue" → Copy **Channel Access Token**
3. Save both somewhere safe (you'll need them in Step 3)

### 1.3 Get Your QR Code

1. In "Messaging API" tab, find your QR code
2. Take a screenshot or note the Official Account ID
3. You'll use this to add the account on LINE later

## Step 2: Push to GitHub (2 minutes)

```bash
# Make sure you're in your project directory
cd /path/to/product-availability-monitor

# Add all files
git add .

# Commit
git commit -m "Ready for Render deployment"

# Push to GitHub
git push origin main
```

## Step 3: Deploy to Render (5 minutes)

### 3.1 Create Web Service

1. Go to [Render Dashboard](https://dashboard.render.com/)
2. Click "New +" → "Web Service"
3. Connect your GitHub account (if not already connected)
4. Select your repository
5. Configure:
   - **Name:** `product-monitor` (or your choice)
   - **Environment:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Plan:** Free (or your choice)

### 3.2 Set Environment Variables

In the "Environment" section, add:

1. Click "Add Environment Variable"
2. Add `LINE_CHANNEL_ACCESS_TOKEN`:
   - Key: `LINE_CHANNEL_ACCESS_TOKEN`
   - Value: [Paste your token from Step 1.2]

3. Add `LINE_CHANNEL_SECRET`:
   - Key: `LINE_CHANNEL_SECRET`
   - Value: [Paste your secret from Step 1.2]

### 3.3 Deploy

1. Click "Create Web Service"
2. Wait for deployment (2-3 minutes)
3. Once deployed, copy your app URL: `https://your-app.onrender.com`

## Step 4: Configure LINE Webhook (2 minutes)

1. Go back to [LINE Developers Console](https://developers.line.biz/console/)
2. Select your channel
3. Go to "Messaging API" tab
4. Find "Webhook settings"
5. Set **Webhook URL** to: `https://your-app.onrender.com/webhook/line`
   (Replace `your-app` with your actual Render app name)
6. Click "Update"
7. Click "Verify" - should show success ✅
8. Toggle "Use webhook" to **ON**
9. Toggle "Auto-reply messages" to **OFF**

## Step 5: Test Everything (3 minutes)

### 5.1 Add Official Account on LINE

1. Open LINE app on your phone
2. Scan the QR code from Step 1.3
3. Add the Official Account
4. You should receive a welcome message with a 6-character code (e.g., "ABC123")

### 5.2 Register in Web App

1. Open your app: `https://your-app.onrender.com`
2. Scroll to "LINE Registration" section
3. Enter the 6-character code
4. Click "Register"
5. You should see "✅ Registration successful"

### 5.3 Send Test Notification

1. In the web app, click "Send Test Notification"
2. Check your LINE app - you should receive a test message
3. If you got the message, everything is working! 🎉

### 5.4 Add a Product

1. In the web app, paste a Toylaxy product URL
2. Click "Add Product"
3. The product will be monitored
4. When it becomes available, you'll get a LINE notification!

## Troubleshooting

### Webhook Verification Failed

**Problem:** Webhook verification shows error in LINE console

**Solution:**
- Double-check webhook URL: `https://your-app.onrender.com/webhook/line`
- Verify `LINE_CHANNEL_SECRET` is set correctly in Render
- Check Render logs for errors (Dashboard → Logs)

### Not Receiving Welcome Message

**Problem:** No message when adding Official Account

**Solution:**
- Verify webhook is enabled in LINE console
- Check "Use webhook" is ON
- Check Render logs for webhook events
- Try unfollowing and re-adding the Official Account

### Registration Code Not Working

**Problem:** "Invalid or expired code" error

**Solution:**
- Codes expire after 10 minutes - get a new one
- Unfollow and re-add Official Account to get new code
- Make sure you're entering exactly 6 characters
- Check for typos (codes are case-sensitive)

### Test Notification Not Received

**Problem:** Test notification button doesn't send message

**Solution:**
- Verify you're registered (check status in UI)
- Check `LINE_CHANNEL_ACCESS_TOKEN` is set correctly
- Make sure you haven't blocked the Official Account
- Check Render logs for LINE API errors

## What's Next?

Now that everything is working:

1. **Share with others:** Give them your Official Account QR code
2. **Add products:** Start monitoring Toylaxy products
3. **Monitor logs:** Check Render dashboard for any issues
4. **Upgrade if needed:** Consider Render paid plan for persistent storage

## Quick Reference

### Your URLs

- **Web App:** `https://__________.onrender.com`
- **Webhook:** `https://__________.onrender.com/webhook/line`
- **Render Dashboard:** https://dashboard.render.com/
- **LINE Console:** https://developers.line.biz/console/

### Your Credentials (Keep Secret!)

- **Channel Access Token:** `__________`
- **Channel Secret:** `__________`
- **Official Account ID:** `@__________`

### Important Commands

```bash
# View Render logs
# Go to Dashboard → Your Service → Logs

# Update environment variables
# Go to Dashboard → Your Service → Environment

# Redeploy
# Go to Dashboard → Your Service → Manual Deploy
```

## Need More Help?

- **Full Guide:** See [DEPLOYMENT.md](DEPLOYMENT.md)
- **Checklist:** Use [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md)
- **Architecture:** Read [ARCHITECTURE.md](ARCHITECTURE.md)
- **Render Docs:** https://render.com/docs
- **LINE Docs:** https://developers.line.biz/en/docs/

## Success! 🎉

If you've completed all steps and received the test notification, congratulations! Your Product Availability Monitor is now live and ready to send you LINE notifications when products become available.

**Time to celebrate!** 🥳📦🔔
