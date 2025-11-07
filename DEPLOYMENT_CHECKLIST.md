# Deployment Checklist

Use this checklist to ensure you complete all steps for deploying to Render with LINE webhook integration.

## Pre-Deployment

- [ ] Code is committed and pushed to GitHub
- [ ] `package.json` has correct start script: `"start": "node src/index.js"`
- [ ] `render.yaml` file exists in repository root
- [ ] All dependencies are listed in `package.json`

## LINE Messaging API Setup

- [ ] Created LINE Developers account
- [ ] Created LINE Official Account
- [ ] Created Messaging API channel
- [ ] Generated Channel Access Token (long-lived)
- [ ] Copied Channel Secret
- [ ] Saved QR code for users to follow Official Account

## Render Deployment

- [ ] Created Render account
- [ ] Connected GitHub repository to Render
- [ ] Created new Web Service
- [ ] Set environment variable: `LINE_CHANNEL_ACCESS_TOKEN`
- [ ] Set environment variable: `LINE_CHANNEL_SECRET`
- [ ] Deployed successfully (check logs for errors)
- [ ] Noted the Render app URL: `https://__________.onrender.com`

## LINE Webhook Configuration

- [ ] Set Webhook URL in LINE Developers Console: `https://your-app.onrender.com/webhook/line`
- [ ] Verified webhook (should show success)
- [ ] Enabled "Use webhook" toggle
- [ ] Disabled "Auto-reply messages"
- [ ] Disabled "Greeting messages" (optional)

## Testing

- [ ] Opened LINE app on phone
- [ ] Scanned QR code and followed Official Account
- [ ] Received welcome message with registration code
- [ ] Opened web app in browser
- [ ] Entered registration code successfully
- [ ] Added a test product URL
- [ ] Verified product monitoring is working (check logs)

## Post-Deployment

- [ ] Bookmarked Render dashboard for monitoring
- [ ] Bookmarked LINE Developers Console
- [ ] Documented webhook URL for reference
- [ ] Tested unfollow/refollow flow
- [ ] Verified notifications are sent when products become available

## Troubleshooting Completed

If you encountered issues, mark what you fixed:

- [ ] Fixed webhook verification errors
- [ ] Fixed LINE message sending errors
- [ ] Fixed registration code issues
- [ ] Reviewed and understood application logs
- [ ] Tested error scenarios

## Notes

Write any important notes or customizations here:

```
Render App URL: https://__________.onrender.com
Webhook URL: https://__________.onrender.com/webhook/line
LINE Official Account ID: @__________
Deployment Date: __________
```

## Next Steps

After successful deployment:

1. Share the LINE Official Account QR code with users
2. Monitor the Render logs for any issues
3. Test with real product URLs
4. Consider upgrading Render plan if needed for persistence
5. Set up monitoring/alerting for the application
