# Deployment Guide

This guide will help you deploy the Secure E2EE Chat application to production.

## Prerequisites

- A Cloudflare account (free tier works)
- Wrangler CLI installed globally
- Node.js and npm installed
- A Vercel, Netlify, or other hosting account for the Next.js frontend

## Step 1: Deploy Cloudflare Worker

### 1.1 Install Wrangler CLI

```bash
npm install -g wrangler
```

### 1.2 Authenticate with Cloudflare

```bash
wrangler login
```

This will open a browser window where you can log in to your Cloudflare account.

### 1.3 Create KV Namespace

You need two KV namespaces - one for production and one for preview/testing.

```bash
# Production namespace
wrangler kv:namespace create "CHAT_ROOMS"

# Preview namespace (for testing)
wrangler kv:namespace create "CHAT_ROOMS" --preview
```

You'll get output like this:

```
🌀 Creating namespace with title "secure-e2ee-chat-CHAT_ROOMS"
✨ Success!
Add the following to your configuration file in your kv_namespaces array:
{ binding = "CHAT_ROOMS", id = "abc123def456..." }

Add the following to your configuration file in your preview_namespaces array:
{ binding = "CHAT_ROOMS", id = "xyz789uvw012..." }
```

### 1.4 Update wrangler.toml

Open `wrangler.toml` and replace the placeholder KV namespace IDs with the actual IDs from step 1.3:

```toml
[[kv_namespaces]]
binding = "CHAT_ROOMS"
id = "YOUR_PRODUCTION_NAMESPACE_ID"
preview_id = "YOUR_PREVIEW_NAMESPACE_ID"
```

### 1.5 Configure TURN Server

The `wrangler.toml` file includes a TURN server URL. For production, you have several options:

**Option 1: Use Twilio TURN (Free Tier)**
- Sign up at twilio.com
- Get your TURN credentials
- Update the `TURN_URL` variable in wrangler.toml

**Option 2: Use Cloudflare TURN**
- Cloudflare offers TURN services for Enterprise customers
- Contact Cloudflare for access

**Option 3: Use a Public TURN Server**
Several free TURN servers are available for testing:
- `turn:global.turn.twilio.com:3478?transport=udp` (Twilio's public test server)

### 1.6 Deploy the Worker

```bash
cd worker
wrangler deploy
```

You'll see output like:

```
Published secure-e2ee-chat-worker (0.45 sec)
  https://secure-e2ee-chat-worker.your-subdomain.workers.dev
```

Copy this URL - you'll need it for the frontend deployment.

## Step 2: Deploy Next.js Frontend

### Option A: Deploy to Vercel (Recommended)

#### 2.1 Install Vercel CLI

```bash
npm install -g vercel
```

#### 2.2 Set Environment Variables

In Vercel dashboard:
1. Go to your project settings
2. Add environment variables:
   - `WORKER_URL` = your Cloudflare Worker URL from step 1.6
   - `NEXT_PUBLIC_WORKER_URL` = same URL

Or using CLI:
```bash
vercel env add WORKER_URL production
vercel env add NEXT_PUBLIC_WORKER_URL production
```

#### 2.3 Deploy

```bash
vercel
```

Follow the prompts and your app will be live at `https://your-project.vercel.app`

### Option B: Deploy to Netlify

#### 2.1 Install Netlify CLI

```bash
npm install -g netlify-cli
```

#### 2.2 Set Environment Variables

Create a `.env.production` file:
```env
WORKER_URL=https://your-worker.your-subdomain.workers.dev
NEXT_PUBLIC_WORKER_URL=https://your-worker.your-subdomain.workers.dev
```

#### 2.3 Build and Deploy

```bash
npm run build
netlify deploy --prod
```

### Option C: Deploy to Your Own Server

#### 2.1 Build the Application

```bash
npm run build
```

#### 2.2 Set Environment Variables

```bash
export WORKER_URL=https://your-worker.your-subdomain.workers.dev
export NEXT_PUBLIC_WORKER_URL=https://your-worker.your-subdomain.workers.dev
```

#### 2.3 Start Production Server

```bash
npm start
```

Or use a process manager like PM2:
```bash
npm install -g pm2
pm2 start npm --name "secure-chat" -- start
```

## Step 3: Configure Custom Domain (Optional)

### 3.1 Worker Custom Domain

In Cloudflare dashboard:
1. Go to Workers & Pages
2. Select your worker
3. Go to Triggers → Custom Domains
4. Add your custom domain (e.g., `api.yourdomain.com`)

### 3.2 Frontend Custom Domain

In your hosting provider (Vercel/Netlify/etc.), add your custom domain and follow the DNS configuration instructions.

## Step 4: Update Environment Variables

After setting up custom domains, update your environment variables to use the new URLs:

```env
WORKER_URL=https://api.yourdomain.com
NEXT_PUBLIC_WORKER_URL=https://api.yourdomain.com
```

Redeploy both the worker and frontend with the updated URLs.

## Step 5: Test Your Deployment

1. Open your deployed application in two different browsers
2. Create a room in one browser
3. Join the room in the other browser
4. Exchange signals and verify secure connection
5. Send encrypted messages
6. Verify messages appear in both browsers

## Security Considerations for Production

### 1. TURN Server Authentication

For production, use authenticated TURN servers rather than public ones:
- Generate strong TURN credentials
- Use short-lived credentials if possible
- Rotate credentials regularly

### 2. Rate Limiting

Add rate limiting to your Cloudflare Worker:
- Use Cloudflare Workers KV for rate limit tracking
- Limit room creation and message sending

### 3. Monitoring

Set up monitoring:
- Use Cloudflare Analytics for worker metrics
- Monitor KV usage and costs
- Set up alerts for errors or unusual activity

### 4. HTTPS

Ensure all endpoints use HTTPS:
- Cloudflare Workers automatically provide HTTPS
- Configure SSL certificates for your frontend hosting

### 5. CORS Configuration

Review and restrict CORS headers in production:
- Only allow your frontend domain
- Remove wildcard `*` if possible

## Cost Estimation

### Cloudflare (Free Tier)
- Workers: 100,000 requests/day free
- KV: 100,000 reads/day, 1,000 writes/day free
- Should be sufficient for small to medium usage

### Frontend Hosting
- Vercel Free Tier: 100GB bandwidth/month
- Netlify Free Tier: 100GB bandwidth/month
- Should be sufficient for most use cases

## Scaling Considerations

### High Traffic

If you expect high traffic:
1. Upgrade to Cloudflare Workers Paid plan
2. Use Cloudflare Durable Objects for state management
3. Consider using a CDN for static assets
4. Implement message pagination for long chats

### Global Users

Cloudflare Workers and KV are globally distributed, but:
1. Consider regional KV namespaces for better performance
2. Use edge caching where appropriate
3. Monitor latency from different regions

## Troubleshooting Deployment

### Worker Deployment Fails

```bash
# Check for typos in wrangler.toml
# Verify KV namespace IDs are correct
# Ensure you're authenticated: wrangler whoami
```

### Frontend Can't Connect to Worker

1. Check CORS headers in worker
2. Verify WORKER_URL is correct
3. Check browser console for errors
4. Test worker endpoint directly: `curl https://your-worker.workers.dev/api/turn-config`

### P2P Connection Issues

1. Verify TURN server is accessible
2. Check firewall settings
3. Ensure both users have stable internet
4. Try different TURN servers

### KV Not Working

```bash
# List namespaces
wrangler kv:namespace list

# Test KV directly
wrangler kv:key put --binding=CHAT_ROOMS "test" "value"
wrangler kv:key get --binding=CHAT_ROOMS "test"
```

## Backup and Recovery

### KV Backup

KV doesn't support automatic backups. Implement:
1. Periodic export of KV data to other storage
2. Keep a copy of encryption keys if needed

### Frontend Backup

Your frontend is static code - keep it in git. Use:
```bash
git push origin main
```

## Updates and Maintenance

### Updating the Worker

```bash
cd worker
# Make changes
wrangler deploy
```

### Updating the Frontend

```bash
# Make changes
npm run build
# Deploy to your hosting provider
vercel --prod  # or your deployment command
```

### Monitoring

Regular checks:
1. Review Cloudflare dashboard analytics
2. Check KV usage and costs
3. Monitor error rates
4. Review user feedback

## Support

For issues with:
- **Cloudflare Workers**: https://developers.cloudflare.com/workers/
- **Wrangler**: https://developers.cloudflare.com/workers/wrangler/
- **Vercel**: https://vercel.com/docs
- **Netlify**: https://docs.netlify.com/

## Next Steps

After deployment:
1. Share with friends for testing
2. Gather feedback
3. Monitor usage and costs
4. Implement features based on user needs
5. Keep dependencies updated

Remember to regularly:
- Update dependencies
- Review and rotate TURN credentials
- Monitor for security advisories
- Backup any critical data
