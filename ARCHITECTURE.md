# Architecture Documentation

## System Overview

The Secure E2EE Chat application uses a zero-knowledge architecture where the server stores only encrypted data and cannot access message content.

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER A (Browser)                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ React UI     │  │ Web Crypto   │  │ Simple-Peer (WebRTC)│  │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘  │
│         │                 │                      │               │
│         └─────────────────┴──────────────────────┘               │
│                           │                                      │
│                           ▼                                      │
│                   ECDH Key Generation                           │
│                   AES-GCM Encryption                            │
└───────────────────────────┼─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Peer-to-Peer (WebRTC)                        │
│              ┌────────────────────────────┐                      │
│              │  TURN Server (Cloudflare) │                      │
│              │  NAT Traversal           │                      │
│              └────────────────────────────┘                      │
│                           │                                      │
│              ▼─────────────┴─────────────▼                      │
│              │ Secure P2P Connection     │                      │
│              │ Encryption Key Exchange   │                      │
│              └──────────────────────────┘                       │
└────────────────────────────┬───────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                         USER B (Browser)                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ React UI     │  │ Web Crypto   │  │ Simple-Peer (WebRTC)│  │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘  │
│         │                 │                      │               │
│         └─────────────────┴──────────────────────┘               │
│                           │                                      │
│                           ▼                                      │
│                   ECDH Key Derivation                           │
│                   AES-GCM Decryption                            │
└───────────────────────────┼─────────────────────────────────────┘
                            │
                            │ Encrypted Message
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Cloudflare Worker (API)                      │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  REST API Endpoints                                      │   │
│  │  • POST /api/rooms                                      │   │
│  │  • GET /api/rooms/:id                                   │   │
│  │  • POST /api/rooms/:id/messages                         │   │
│  │  • GET /api/rooms/:id/messages                          │   │
│  └─────────────────────────┬────────────────────────────────┘   │
└────────────────────────────┼────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                 Cloudflare KV Storage                           │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Key: room:{roomId}                                     │   │
│  │  Value: {                                                │   │
│  │    id: string,                                           │   │
│  │    createdAt: number,                                    │   │
│  │    messages: [                                          │   │
│  │      {                                                   │   │
│  │        id: string,                                       │   │
│  │        encryptedData: "base64...",  ← ONLY ENCRYPTED    │   │
│  │        iv: "base64...",                                │   │
│  │        timestamp: number,                               │   │
│  │        senderId: string                                  │   │
│  │      }                                                   │   │
│  │    ],                                                    │   │
│  │    expiresAt: number                                    │   │
│  │  }                                                       │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

## Data Flow

### 1. Room Creation Flow

```
User A: Click "Create Room"
  ↓
Frontend: Generate ECDH key pair
  ↓
Frontend: POST /api/rooms (via Next.js proxy)
  ↓
Next.js API: Proxy to Cloudflare Worker
  ↓
Cloudflare Worker: Create KV entry
  ↓
Worker Response: { roomId: "uuid" }
  ↓
Frontend: Display Room ID to User A
  ↓
User A: Share Room ID with User B (any channel)
```

### 2. Room Joining Flow

```
User B: Enter Room ID
  ↓
Frontend: Generate ECDH key pair
  ↓
Frontend: GET /api/rooms/:roomId
  ↓
Cloudflare Worker: Check KV for room
  ↓
Worker Response: { roomId, createdAt, expiresAt }
  ↓
Frontend: Initialize Simple-Peer (receiver)
  ↓
Frontend: Wait for signal from User A
```

### 3. P2P Connection Flow

```
User A (Initiator):
  ↓
Simple-Peer creates offer signal
  ↓
Frontend: Display signal (JSON)
  ↓
User A: Copy and share signal with User B

User B (Receiver):
  ↓
User B: Paste signal from User A
  ↓
Simple-Peer creates answer signal
  ↓
Frontend: Display answer signal
  ↓
User B: Share answer with User A

Both Users:
  ↓
Simple-Peer establishes WebRTC connection
  ↓
Connection: encrypted via DTLS (TURN server assists)
  ↓
Frontend: Exchange ECDH public keys over P2P channel
  ↓
Frontend: Derive shared secret using ECDH
  ↓
Result: Both users have same AES-GCM encryption key
  ↓
Connection Status: "Secure connection established!"
```

### 4. Message Sending Flow

```
User A: Type message and click "Send"
  ↓
Frontend: Get AES-GCM key from P2P exchange
  ↓
Web Crypto API: Generate random IV (12 bytes)
  ↓
Web Crypto API: Encrypt message with AES-GCM
  ↓
Frontend: POST /api/rooms/:roomId/messages
  Body: {
    encryptedData: "base64...",  ← Encrypted!
    iv: "base64...",
    senderId: "uuid"
  }
  ↓
Cloudflare Worker: Append to messages array in KV
  ↓
Worker Response: { messageId: "uuid" }
  ↓
Frontend: Display decrypted message to User A
  ↓
Frontend: Set lastSeen timestamp
```

### 5. Message Receiving Flow

```
User B: Polling interval triggers (every 2 seconds)
  ↓
Frontend: GET /api/rooms/:roomId/messages?lastSeen=timestamp
  ↓
Cloudflare Worker: Return messages after lastSeen
  ↓
Worker Response: { messages: [...] }
  ↓
Frontend: For each message:
  - Get AES-GCM key from P2P exchange
  - Decrypt with AES-GCM using IV
  - Display decrypted message
  - Update lastSeen timestamp
```

## Security Layers

### Layer 1: Transport Security
```
HTTPS/TLS for all API calls
├─ Frontend → Next.js API: HTTPS
├─ Next.js → Cloudflare Worker: HTTPS
└─ WebRTC: DTLS encryption
```

### Layer 2: Key Exchange Security
```
ECDH (Elliptic Curve Diffie-Hellman)
├─ Curve: P-256 (secp256r1)
├─ Forward secrecy: Yes
└─ Man-in-the-middle protection: Via WebRTC authentication
```

### Layer 3: Message Encryption
```
AES-GCM (Galois/Counter Mode)
├─ Key length: 256 bits
├─ IV: 12 random bytes per message
├─ Authenticated encryption: Yes (built-in MAC)
└─ Confidentiality + Integrity
```

### Layer 4: Storage Security
```
Zero-Knowledge Storage
├─ Server sees only: encrypted data + IV
├─ Server never sees: plaintext, keys
└─ Without key: encrypted data is useless
```

## Component Responsibilities

### Frontend (Next.js)

**React UI Components** (`app/components/`):
- `CreateRoom.tsx`: Room creation and joining UI
- `ChatRoom.tsx`: Chat interface and P2P connection management

**Utility Libraries** (`app/lib/`):
- `crypto.ts`: All cryptographic operations
  - Key generation (ECDH, AES)
  - Key derivation (ECDH shared secret)
  - Encryption (AES-GCM)
  - Decryption (AES-GCM)
  - Key import/export

- `p2p.ts`: WebRTC P2P management
  - Simple-Peer wrapper
  - Signal generation/handling
  - Key exchange over P2P
  - Message passing

- `chat-client.ts`: API client
  - Room operations
  - Message sending/receiving
  - Polling for new messages

**API Routes** (`app/api/`):
- Proxy requests to Cloudflare Worker
- Handle CORS
- Manage environment variables

### Backend (Cloudflare Worker)

**Main Worker** (`worker/index.ts`):
- REST API endpoints
- CORS handling
- Cloudflare KV operations
- Room and message management

**Storage** (Cloudflare KV):
- Room metadata
- Encrypted messages
- Automatic expiration (24 hours)

### Infrastructure

**TURN Server** (Cloudflare):
- WebRTC NAT traversal
- Relay for restrictive networks
- Assists P2P connection establishment

## Security Properties

### Confidentiality
✓ Messages encrypted before leaving client
✓ Server never sees plaintext
✓ Only key owners can decrypt

### Integrity
✓ AES-GCM provides authentication
✓ Tampered messages detected
✓ IV prevents replay attacks

### Forward Secrecy
✓ Ephemeral keys for each session
✓ Compromise of long-term keys doesn't expose past messages

### Authentication
✓ WebRTC DTLS provides peer authentication
✓ Only participants with correct keys can communicate

### Availability
✓ Cloudflare global edge network
✓ KV replication across regions
✓ Worker auto-scaling

## Threat Model

### What We Protect Against

**Server Compromise**:
- ❌ Attacker cannot read messages (encrypted)
- ❌ Attacker cannot decrypt past messages (keys not stored)
- ⚠️ Attacker could inject/delete messages (but not read)

**Network Eavesdropping**:
- ✅ Messages encrypted end-to-end
- ✅ Keys exchanged via P2P
- ✅ Transport layer encryption (TLS)

**Man-in-the-Middle**:
- ✅ WebRTC DTLS authentication
- ✅ Keys exchanged over authenticated channel

**Database Breach**:
- ❌ Only encrypted data exposed
- ❌ Keys not stored
- ❌ Cannot decrypt without keys

### Limitations

**No Forward Secrecy After Key Derivation**:
- Once shared key is derived, it's used for all messages
- Compromise of one key could expose all messages in that room

**No Perfect Forward Secrecy**:
- Keys are derived once per session
- Not ratcheted like Signal protocol

**No Server-Side Message Validation**:
- Server cannot validate message structure (encrypted)
- Could store malicious encrypted content

**No Replay Protection Beyond IV**:
- IV uniqueness prevents replay of same ciphertext
- But no explicit sequence numbers

## Performance Characteristics

### Latency

- API calls: ~50-200ms (Cloudflare edge)
- P2P connection establishment: 1-5s
- Message encryption/decryption: <10ms
- Polling interval: 2s

### Storage

- Room metadata: ~200 bytes
- Encrypted message: ~100-500 bytes
- Max messages: Unlimited (but KV has size limits)

### Bandwidth

- Signal exchange: ~2-5 KB
- Encrypted message: ~100-500 bytes
- Polling overhead: ~1 KB every 2s

### Scalability

- Cloudflare Workers: Auto-scale to millions of requests
- KV: 100K reads/day (free tier)
- P2P: Direct connection (no server bandwidth)

## Future Enhancements

### Security Improvements
- [ ] Double Ratchet protocol for perfect forward secrecy
- [ ] Message authentication codes (HMAC)
- [ ] Key rotation for long conversations
- [ ] Zero-knowledge proof of room ownership

### Feature Enhancements
- [ ] File sharing (encrypted)
- [ ] Voice/video calls (WebRTC)
- [ ] Message deletion requests
- [ ] Read receipts
- [ ] Typing indicators
- [ ] Multiple participants (group chat)

### UX Improvements
- [ ] QR code for easy signal sharing
- [ ] Push notifications
- [ ] Offline mode with queue
- [ ] Message search (local)
- [ ] Export chat history (decrypted)

### Infrastructure
- [ ] Durable Objects for better state management
- [ ] Message queues for reliability
- [ ] Rate limiting and abuse prevention
- [ ] Analytics and monitoring
