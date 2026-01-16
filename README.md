# 🔒 Secure E2EE Chat Rooms

Single-use temporary end-to-end encrypted chat rooms built with Next.js, Cloudflare Workers, and WebRTC.

## Features

- **End-to-End Encryption**: Messages are encrypted on the client before being sent to the server
- **P2P Key Exchange**: Encryption keys are exchanged securely via WebRTC using Cloudflare TURN servers
- **Temporary Rooms**: Messages and rooms automatically expire after 24 hours
- **Zero-Knowledge Architecture**: Server only stores encrypted data and cannot read messages
- **Simple-Powered WebRTC**: Easy peer-to-peer connections through WebRTC
- **Cloudflare KV Storage**: Fast, globally distributed storage for encrypted messages

## Architecture

### Security Flow

1. **Room Creation**: User creates a room → generates ECDH key pair
2. **Peer Connection**: Second user joins → WebRTC P2P connection established via Cloudflare TURN
3. **Key Exchange**: Public keys exchanged through secure P2P channel
4. **Shared Secret**: Both parties derive the same shared secret using ECDH
5. **Message Encryption**: Messages encrypted with AES-GCM (256-bit) using shared secret
6. **Encrypted Storage**: Only encrypted messages stored in Cloudflare KV
7. **Automatic Expiry**: Rooms and messages expire after 24 hours

### Components

- **Frontend (Next.js)**:
  - React components for chat UI
  - Web Crypto API for encryption/decryption
  - Simple-Peer for WebRTC P2P connections

- **Backend (Cloudflare Worker)**:
  - REST API for room and message management
  - Cloudflare KV for encrypted message storage
  - CORS-enabled endpoints

## Getting Started

### Prerequisites

- Node.js 18+ installed
- npm or yarn package manager
- Cloudflare account (for deployment)
- wrangler CLI installed

### Installation

1. **Clone and install dependencies**:

```bash
npm install
```

2. **Set up environment variables**:

```bash
cp .env.example .env.local
```

Edit `.env.local` with your configuration:
```env
WORKER_URL=http://localhost:8787
NEXT_PUBLIC_WORKER_URL=http://localhost:8787
```

3. **Set up Cloudflare Worker**:

Create a Cloudflare KV namespace:
```bash
wrangler kv:namespace create "CHAT_ROOMS"
wrangler kv:namespace create "CHAT_ROOMS" --preview
```

Update `wrangler.toml` with the returned namespace IDs.

4. **Start the development servers**:

Terminal 1 - Start Cloudflare Worker:
```bash
cd worker
wrangler dev
```

Terminal 2 - Start Next.js app:
```bash
npm run dev
```

5. **Open the application**:

Navigate to [http://localhost:3000](http://localhost:3000)

### Deployment

#### Deploy Cloudflare Worker

```bash
cd worker
wrangler deploy
```

Update your `.env.local` with the deployed worker URL:
```env
WORKER_URL=https://your-worker-name.your-subdomain.workers.dev
NEXT_PUBLIC_WORKER_URL=https://your-worker-name.your-subdomain.workers.dev
```

#### Deploy Next.js App

Deploy to Vercel, Netlify, or any Node.js hosting platform:
```bash
npm run build
npm start
```

## Usage

### Creating a Room

1. Click "Create Room"
2. A unique Room ID will be generated
3. Share the Room ID with the person you want to chat with

### Joining a Room

1. Click "Join Room"
2. Enter the Room ID shared with you
3. Wait for the secure connection to establish

### Sending Messages

Once the secure connection is established:
- Type your message in the input field
- Click "Send" or press Enter
- Messages are encrypted before being sent

## Security Details

### Encryption

- **Key Exchange**: ECDH (Elliptic Curve Diffie-Hellman) on P-256 curve
- **Message Encryption**: AES-GCM (Galois/Counter Mode) with 256-bit keys
- **IV Generation**: Cryptographically secure random 12-byte IV for each message
- **Key Derivation**: ECDH-derived shared secrets used for AES encryption

### WebRTC and TURN

- **P2P Connection**: WebRTC for direct peer-to-peer communication
- **TURN Server**: Cloudflare TURN for NAT traversal
- **Signaling**: Manual signal exchange via copy-paste (no signaling server needed)

### Data Storage

- **Encrypted Only**: Server only stores encrypted message blobs
- **No Plaintext**: Original message content never reaches the server
- **Auto-Expiry**: Rooms and messages automatically expire after 24 hours

### Privacy

- **No User Accounts**: No registration or authentication required
- **No Metadata**: Minimal metadata stored (timestamps, sender IDs)
- **Single-Use**: Each room is temporary and disposable
- **Zero-Knowledge**: Server cannot access message content

## API Endpoints

### Create Room
```
POST /api/rooms
Response: { roomId: string }
```

### Get Room Info
```
GET /api/rooms/:roomId
Response: { roomId, createdAt, expiresAt }
```

### Send Message
```
POST /api/rooms/:roomId/messages
Body: { encryptedData, iv, senderId }
Response: { messageId: string }
```

### Get Messages
```
GET /api/rooms/:roomId/messages?lastSeen=timestamp
Response: { messages: [...] }
```

### TURN Config
```
GET /api/turn-config
Response: { urls: string }
```

## Development

### Project Structure

```
.
├── app/
│   ├── components/        # React components
│   │   ├── CreateRoom.tsx
│   │   └── ChatRoom.tsx
│   ├── lib/              # Utility libraries
│   │   ├── crypto.ts      # Encryption functions
│   │   ├── p2p.ts         # WebRTC/P2P logic
│   │   └── chat-client.ts # Chat API client
│   ├── api/              # Next.js API routes (proxy to worker)
│   ├── page.tsx          # Main page
│   ├── layout.tsx        # Root layout
│   └── globals.css       # Global styles
├── worker/
│   └── index.ts          # Cloudflare Worker
├── wrangler.toml         # Cloudflare Worker config
└── package.json
```

### Running Tests

```bash
npm run lint
npm run build
```

## Troubleshooting

### Connection Issues

- **P2P Connection Fails**: Ensure both users have stable internet connections
- **Signal Exchange**: Make sure the signal data is copied and pasted correctly
- **TURN Server**: Verify TURN server is accessible (check Cloudflare status)

### Encryption Errors

- **Key Exchange Failed**: Try re-establishing the P2P connection
- **Message Decryption Error**: This indicates corrupted data - try refreshing
- **Browser Compatibility**: Use modern browsers with WebRTC support

### Deployment Issues

- **Worker Not Responding**: Check Wrangler logs: `wrangler tail`
- **CORS Errors**: Verify CORS headers in worker code
- **KV Namespace**: Ensure KV namespace is properly created and configured

## Browser Support

- Chrome/Edge 88+
- Firefox 85+
- Safari 14+
- Requires WebRTC and Web Crypto API support

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Disclaimer

This is a demonstration project. While it implements strong cryptographic principles, always review security-critical applications before production use.
