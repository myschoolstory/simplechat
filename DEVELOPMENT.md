# Development Guide

This guide is for developers who want to contribute to or modify the Secure E2EE Chat application.

## Development Setup

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Git
- Code editor (VS Code recommended)
- Browser with WebRTC support (Chrome, Firefox, Safari, Edge)

### Initial Setup

1. **Clone the repository** (if not already done):
```bash
git clone <repository-url>
cd secure-e2ee-chat
```

2. **Install dependencies**:
```bash
npm install
```

3. **Set up environment variables**:
```bash
cp .env.example .env.local
```

4. **Set up Cloudflare KV namespaces** (for local development with Worker):
```bash
wrangler kv:namespace create "CHAT_ROOMS" --preview
```

Update `wrangler.toml` with the preview ID.

### Running the Application

You need two terminal windows:

**Terminal 1 - Cloudflare Worker**:
```bash
npm run worker:dev
```

**Terminal 2 - Next.js Frontend**:
```bash
npm run dev
```

Open http://localhost:3000 in your browser.

### Recommended VS Code Extensions

- ESLint
- Prettier
- Tailwind CSS IntelliSense
- TypeScript and JavaScript Language Features
- GitLens
- Thunder Client (for API testing)

## Project Architecture

### Directory Structure

```
secure-e2ee-chat/
├── app/
│   ├── components/          # React UI components
│   │   ├── CreateRoom.tsx  # Room creation/joining UI
│   │   └── ChatRoom.tsx    # Chat interface
│   ├── lib/                # Utility libraries
│   │   ├── crypto.ts       # Cryptography functions
│   │   ├── p2p.ts          # WebRTC P2P logic
│   │   └── chat-client.ts  # Chat API client
│   ├── api/                # Next.js API routes
│   │   ├── rooms/
│   │   │   ├── route.ts
│   │   │   ├── [roomId]/
│   │   │   │   └── route.ts
│   │   │   │   └── messages/
│   │   │   │       └── route.ts
│   ├── page.tsx            # Main page
│   ├── layout.tsx          # Root layout
│   └── globals.css         # Global styles
├── worker/
│   ├── index.ts            # Cloudflare Worker
│   └── tsconfig.json       # Worker TypeScript config
├── types/
│   └── index.d.ts          # Global type definitions
├── public/                 # Static assets
├── wrangler.toml           # Cloudflare Worker config
├── next.config.ts          # Next.js config
├── tailwind.config.ts      # Tailwind CSS config
├── tsconfig.json           # TypeScript config
└── package.json
```

### Data Flow

1. **Room Creation**:
   ```
   User clicks "Create Room"
   → POST /api/rooms
   → Cloudflare Worker creates KV entry
   → Returns roomId
   → User shares roomId
   ```

2. **Room Joining**:
   ```
   User enters roomId
   → GET /api/rooms/:roomId
   → Cloudflare Worker checks KV
   → Returns room info
   → Initialize P2P connection
   ```

3. **P2P Key Exchange**:
   ```
   Both users join
   → Simple-Peer establishes WebRTC connection
   → Exchange ECDH public keys
   → Derive shared secret
   → Encryption key ready
   ```

4. **Sending Messages**:
   ```
   User types message
   → Encrypt with AES-GCM
   → POST /api/rooms/:roomId/messages
   → Store encrypted data in KV
   → Polling fetches new messages
   → Decrypt on client
   → Display message
   ```

## Cryptography Implementation

### Key Generation

**ECDH Key Pair** (for key exchange):
```typescript
const keyPair = await crypto.subtle.generateKey(
  {
    name: "ECDH",
    namedCurve: "P-256",
  },
  true,
  ["deriveKey"]
);
```

**AES Key** (for message encryption - derived from ECDH):
```typescript
const sharedKey = await crypto.subtle.deriveKey(
  {
    name: "ECDH",
    public: publicKey,
  },
  privateKey,
  {
    name: "AES-GCM",
    length: 256,
  },
  true,
  ["encrypt", "decrypt"]
);
```

### Message Encryption

**Encrypt**:
```typescript
const iv = crypto.getRandomValues(new Uint8Array(12));
const encrypted = await crypto.subtle.encrypt(
  { name: "AES-GCM", iv },
  key,
  data
);
```

**Decrypt**:
```typescript
const decrypted = await crypto.subtle.decrypt(
  { name: "AES-GCM", iv },
  key,
  encryptedData
);
```

## WebRTC Implementation

### P2PConnection Class

The `P2PConnection` class wraps `simple-peer` and handles:
- WebRTC connection establishment
- Signal generation and processing
- Key exchange over the P2P channel
- Message passing

### Signal Exchange Flow

1. **Initiator**:
   - Creates SimplePeer instance with `initiator: true`
   - Generates offer signal
   - Shares signal with peer (via copy-paste)
   - Waits for answer

2. **Receiver**:
   - Creates SimplePeer instance with `initiator: false`
   - Receives offer signal from initiator
   - Generates answer signal
   - Shares answer with initiator

3. **Connection Established**:
   - Both peers connected
   - Exchange encryption keys
   - Ready for secure messaging

## API Reference

### Frontend APIs (Next.js Routes)

#### Create Room
```
POST /api/rooms
Response: { roomId: string }
```

#### Get Room
```
GET /api/rooms/:roomId
Response: { roomId: string, createdAt: number, expiresAt: number }
```

#### Send Message
```
POST /api/rooms/:roomId/messages
Body: { encryptedData: string, iv: string, senderId: string }
Response: { messageId: string }
```

#### Get Messages
```
GET /api/rooms/:roomId/messages?lastSeen=timestamp
Response: { messages: Array<Message> }
```

### Worker APIs (Cloudflare Worker)

Same endpoints as above, proxied through Next.js for CORS.

## Testing

### Manual Testing

1. **Test Room Creation**:
   - Open app in browser
   - Create room
   - Verify roomId is generated
   - Copy and verify roomId

2. **Test Room Joining**:
   - Open app in different browser/incognito window
   - Enter roomId
   - Verify connection attempt

3. **Test P2P Connection**:
   - Exchange signals between users
   - Verify connection established
   - Check key exchange completed

4. **Test Encryption**:
   - Send message
   - Check Cloudflare KV (via wrangler dashboard)
   - Verify only encrypted data stored
   - Verify message decrypts correctly

5. **Test Message Polling**:
   - Send message from one user
   - Verify appears in other user's chat
   - Check polling is working

### Debugging

**Enable Debug Logging**:
Add `console.log` statements in relevant files.

**Network Tab**:
Monitor API calls in browser DevTools.

**Cloudflare Worker Logs**:
```bash
wrangler tail
```

**WebRTC Debugging**:
- Chrome: `chrome://webrtc-internals/`
- Firefox: `about:webrtc`

## Common Development Tasks

### Adding a New Feature

1. Plan the feature and data flow
2. Update necessary types/interfaces
3. Implement backend (if needed)
4. Implement frontend components
5. Add tests
6. Update documentation

### Modifying Cryptography

**Caution**: Cryptography changes affect security. Always:
1. Test thoroughly
2. Verify no plaintext is transmitted
3. Test backward compatibility (if needed)
4. Update security documentation

### Adding TURN Servers

Edit `wrangler.toml`:
```toml
[vars]
TURN_URL = "turn:your-turn-server:3478?transport=udp"
```

For authenticated TURN:
```toml
[vars]
TURN_URL = "turn:user:pass@your-turn-server:3478?transport=udp"
```

### Customizing UI Styles

Edit `app/globals.css` for global styles.
Edit component files for component-specific styles.

## Performance Optimization

### Frontend

- Use React.memo for expensive components
- Implement message pagination for long chats
- Debounce input handlers
- Lazy load heavy components

### Backend

- Use Cloudflare KV cache headers
- Implement message pagination
- Consider rate limiting
- Monitor KV usage and costs

### P2P

- Optimize signal data size
- Handle connection failures gracefully
- Implement reconnection logic
- Consider TURN vs STUN based on network conditions

## Debugging Tips

### Common Issues

**P2P Connection Fails**:
- Check TURN server is accessible
- Verify signals are copied correctly
- Check network/firewall settings
- Try STUN-only (no TURN) for testing

**Messages Not Appearing**:
- Check polling interval
- Verify API endpoints working
- Check browser console for errors
- Verify encryption/decryption working

**Worker Not Responding**:
- Check wrangler is running
- Verify KV namespace configured
- Check worker logs with `wrangler tail`
- Test API endpoint directly

### Browser DevTools

**Network Tab**: Monitor all API calls and WebRTC traffic.

**Console**: Check for JavaScript errors and warnings.

**Application Tab**: Inspect local storage and cookies.

**Performance Tab**: Monitor CPU/memory usage.

### Cloudflare Dashboard

Monitor:
- Worker invocations
- KV read/write operations
- Error rates
- Response times

## Contributing

### Code Style

- Use TypeScript strict mode
- Follow existing code conventions
- Add JSDoc comments for complex functions
- Use meaningful variable names
- Keep functions small and focused

### Commit Messages

Use conventional commits:
```
feat: add feature
fix: fix bug
docs: update documentation
style: formatting
refactor: code refactoring
test: add tests
chore: maintenance
```

### Pull Requests

1. Create feature branch
2. Make changes
3. Test thoroughly
4. Update documentation
5. Submit PR with clear description

## Resources

### Documentation
- [WebRTC MDN](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API)
- [Web Crypto API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API)
- [Simple-Peer](https://github.com/feross/simple-peer)
- [Cloudflare Workers](https://developers.cloudflare.com/workers/)

### Security
- [OWASP Crypto](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)
- [WebRTC Security](https://datatracker.ietf.org/doc/html/draft-ietf-rtcweb-security-arch)

### Testing Tools
- [BrowserStack](https://www.browserstack.com/)
- [Sauce Labs](https://saucelabs.com/)

## Questions?

Check existing documentation:
- README.md - Project overview
- DEPLOYMENT.md - Deployment guide
- This file - Development details

Still have questions? Open an issue on GitHub.
