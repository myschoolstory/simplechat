import { encryptMessage, decryptMessage } from "./crypto";

export interface ChatMessage {
  id: string;
  content: string;
  timestamp: number;
  isOwn: boolean;
}

export class ChatClient {
  private roomId: string;
  private workerUrl: string;
  private senderId: string;
  private messages: Map<string, unknown> = new Map();
  private encryptionKey: CryptoKey | null = null;
  private lastSeen: number = 0;
  private pollInterval: NodeJS.Timeout | null = null;

  constructor(roomId: string, workerUrl: string, encryptionKey: CryptoKey) {
    this.roomId = roomId;
    this.workerUrl = workerUrl;
    this.senderId = crypto.randomUUID();
    this.encryptionKey = encryptionKey;
  }

  async sendMessage(content: string): Promise<string> {
    if (!this.encryptionKey) {
      throw new Error("Encryption key not set");
    }

    const { encryptedData, iv } = await encryptMessage(content, this.encryptionKey);

    const response = await fetch(`${this.workerUrl}/api/rooms/${this.roomId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        encryptedData,
        iv,
        senderId: this.senderId,
      }),
    });

    if (!response.ok) {
      throw new Error("Failed to send message");
    }

    const result = await response.json();
    return result.messageId;
  }

  async getMessages(): Promise<ChatMessage[]> {
    const response = await fetch(
      `${this.workerUrl}/api/rooms/${this.roomId}/messages?lastSeen=${this.lastSeen}`
    );

    if (!response.ok) {
      throw new Error("Failed to fetch messages");
    }

    const result = await response.json();
    const messages: ChatMessage[] = [];

    for (const msg of result.messages) {
      try {
        const content = await decryptMessage(msg.encryptedData, msg.iv, this.encryptionKey!);
        messages.push({
          id: msg.id,
          content,
          timestamp: msg.timestamp,
          isOwn: msg.senderId === this.senderId,
        });
        this.lastSeen = Math.max(this.lastSeen, msg.timestamp);
      } catch (error) {
        console.error("Failed to decrypt message:", error);
      }
    }

    return messages;
  }

  startPolling(callback: (messages: ChatMessage[]) => void, interval: number = 2000) {
    this.pollInterval = setInterval(async () => {
      try {
        const messages = await this.getMessages();
        if (messages.length > 0) {
          callback(messages);
        }
      } catch (error) {
        console.error("Polling error:", error);
      }
    }, interval);
  }

  stopPolling() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
  }

  getSenderId(): string {
    return this.senderId;
  }
}
