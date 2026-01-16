# Quick Start Guide

Get started with Secure E2EE Chat in 5 minutes!

## What You'll Need

- Two browser windows (or two devices)
- Stable internet connection
- Modern browser (Chrome, Firefox, Safari, Edge)

## Step-by-Step

### 1. Start the Application

**Option A: Run Locally**

You'll need two terminal windows:

```bash
# Terminal 1: Start Cloudflare Worker
npm run worker:dev

# Terminal 2: Start Next.js App
npm run dev
```

Then open http://localhost:3000 in your browser.

**Option B: Use Deployed Version**

If you have a deployed version, simply open that URL in your browser.

### 2. Create a Room (User A)

1. Click **"Create Room"** button
2. Wait for the Room ID to be generated
3. Click **"Copy Room ID"**
4. Share this Room ID with the other person (via email, chat, text, etc.)

### 3. Join the Room (User B)

In the second browser window (or on another device):

1. Click **"Join Room"** tab
2. Paste the Room ID shared by User A
3. Click **"Join Room"**

### 4. Establish Secure Connection

**User A (Room Creator):**
1. You'll see a signal appear (a long JSON string)
2. Click **"Copy"** to copy the signal
3. Send/share this signal with User B

**User B (Room Joiner):**
1. You'll see a text box for the signal
2. Paste the signal from User A
3. Click **"Connect"**
4. A new signal will appear
5. Copy this answer signal
6. Share it with User A

**User A (Room Creator):**
1. Paste the answer signal from User B
2. The connection will be established automatically
3. You'll see "Secure connection established!"

### 5. Start Chatting!

Once connected:
1. Type your message in the input field
2. Click **"Send"** or press Enter
3. Your message will appear encrypted and then decrypted for the other person
4. Messages appear in real-time with timestamps

### 6. Leave the Room

When done:
- Click the **"Leave Room"** button
- The room and messages will expire after 24 hours automatically

## Important Notes

### Security

✅ **Your messages are encrypted before leaving your device**
✅ **The server cannot read your messages**
✅ **Only you and the other person can decrypt them**

### Privacy

✅ **No account or registration required**
✅ **No personal data stored**
✅ **No IP tracking**
✅ **Rooms automatically expire in 24 hours**

### Limitations

⚠️ **Share the Room ID securely** - anyone with the Room ID can join
⚠️ **Messages are temporary** - they disappear after 24 hours
⚠️ **Both users need to be online** - no offline messaging

## Tips for Best Experience

### Signal Exchange

The signal exchange happens once when connecting:
- Copy the entire signal (it's a long string)
- Share it via a secure channel if possible
- Both signals must be exchanged correctly

### Browser Compatibility

Works best in:
- Chrome/Edge 88+
- Firefox 85+
- Safari 14+

### Connection Issues

If the connection fails:
1. Check your internet connection
2. Refresh the page and try again
3. Make sure signals are copied completely
4. Try using a different browser

### Message Speed

Messages appear almost instantly once connected. If there's a delay:
- Check your internet connection
- The polling happens every 2 seconds
- Large messages may take slightly longer

## Example Conversation Flow

```
[User A creates room]
→ Room ID: abc123-def456-ghi789

[User A shares Room ID with User B]

[User B joins room]
→ User B clicks "Connect to Room"
→ User B pastes signal from User A
→ User B gets answer signal

[User A completes connection]
→ User A pastes answer signal from User B
→ Connection established!

[Chat begins]
User A: "Hello! 👋"
User B: "Hi there! How are you?"
User A: "Great! This is encrypted!"
```

## Troubleshooting

### "Room not found"
- Check the Room ID is correct
- Make sure the room hasn't expired (24 hours)
- The room creator may have left already

### "Connection failed"
- Check both users have internet
- Make sure signals are copied completely
- Try refreshing and starting over

### "Messages not appearing"
- Wait a few seconds (polling delay)
- Check the connection is established
- Try refreshing the page

### Can't copy signal
- Use Ctrl+C (Cmd+C on Mac)
- Right-click and select "Copy"
- Make sure you're copying from the correct box

## Advanced Usage

### Multiple Chats

You can:
- Open multiple rooms in different tabs
- Chat with different people simultaneously
- Each room has its own encryption keys

### Room Duration

Rooms last 24 hours from creation. After that:
- Room ID becomes invalid
- All messages are deleted
- Encryption keys are lost

### No Tracking

The app doesn't track:
- Who you chat with
- What you say
- Your location
- Your identity

## Security Best Practices

### DO
✅ Share Room ID through secure channels
✅ Verify connection status is green
✅ Exit room when done
✅ Use HTTPS (automatic with deployed version)

### DON'T
❌ Share Room ID publicly
❌ Leave rooms open for extended periods
❌ Use for sensitive financial or medical data
❌ Screenshot and share sensitive conversations

## FAQ

**Q: Can the server read my messages?**
A: No. Messages are encrypted before being sent. The server only stores encrypted data.

**Q: How long do messages last?**
A: Messages and rooms expire after 24 hours.

**Q: Can I retrieve deleted messages?**
A: No. Once expired, messages are permanently deleted.

**Q: Can more than 2 people join a room?**
A: Currently, rooms support 2 users. Group chat may be added in the future.

**Q: Do I need to install anything?**
A: No. The app runs in your browser. Just open the URL.

**Q: Is my IP address logged?**
A: The server sees connection IP addresses for routing, but not linked to messages.

**Q: Can I use this on mobile?**
A: Yes! The app is responsive and works on mobile browsers.

**Q: What happens if I lose connection?**
A: You can reconnect by rejoining the room. The Room ID stays the same, but you'll need to re-establish the P2P connection.

**Q: Is this app really secure?**
A: Yes, it uses industry-standard cryptography (AES-GCM 256-bit, ECDH P-256). However, for maximum security, always share Room IDs through secure channels.

## Next Steps

- Read the [README.md](README.md) for full features
- Check [DEPLOYMENT.md](DEPLOYMENT.md) to deploy your own
- See [ARCHITECTURE.md](ARCHITECTURE.md) for technical details
- Review [DEVELOPMENT.md](DEVELOPMENT.md) to contribute

## Need Help?

- Check the troubleshooting section above
- Review the full documentation
- Open an issue on GitHub

Enjoy secure, private chatting! 🔒
