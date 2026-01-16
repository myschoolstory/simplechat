import SimplePeer from "simple-peer";
import { exportPublicKey, importPublicKey, deriveSharedKey, generateKeyPair } from "./crypto";

export interface SignalingData {
  type: "offer" | "answer" | "candidate" | "key";
  data: unknown;
}

export class P2PConnection {
  private peer: SimplePeer.Instance | null = null;
  private keyPair: CryptoKeyPair | null = null;
  private sharedKey: CryptoKey | null = null;
  private onMessageCallback: ((message: string) => void) | null = null;
  private onConnectedCallback: (() => void) | null = null;
  private onSignalCallback: ((data: SignalingData) => void) | null = null;

  constructor(isInitiator: boolean) {
    this.peer = new SimplePeer({
      initiator: isInitiator,
      trickle: true,
    });

    this.peer.on("signal", (data) => {
      this.onSignalCallback?.({ type: "offer" in data ? "offer" : "answer" in data ? "answer" : "candidate", data });
    });

    this.peer.on("connect", () => {
      this.exchangeKeys();
    });

    this.peer.on("data", async (data) => {
      try {
        const message = JSON.parse(data.toString());
        if (message.type === "key") {
          await this.handleKeyExchange(message.publicKey);
        } else if (message.type === "message") {
          this.onMessageCallback?.(message.content);
        }
      } catch (error) {
        console.error("Error parsing message:", error);
      }
    });

    this.peer.on("error", (error) => {
      console.error("Peer error:", error);
    });

    this.initializeKeys();
  }

  private async initializeKeys() {
    this.keyPair = await generateKeyPair();
  }

  private async exchangeKeys() {
    if (!this.keyPair) return;

    const publicKey = await exportPublicKey(this.keyPair.publicKey);
    this.peer?.send(JSON.stringify({ type: "key", publicKey }));
  }

  private async handleKeyExchange(publicKeyStr: string) {
    if (!this.keyPair) return;

    const publicKey = await importPublicKey(publicKeyStr);
    this.sharedKey = await deriveSharedKey(this.keyPair.privateKey, publicKey);
    this.onConnectedCallback?.();
  }

  sendSignal(data: SignalingData) {
    if (data.type === "offer" || data.type === "answer") {
      this.peer?.signal(data.data as SimplePeer.SignalData);
    } else if (data.type === "candidate") {
      this.peer?.signal(data.data as SimplePeer.SignalData);
    }
  }

  sendEncryptedMessage(message: string) {
    if (!this.peer || !this.peer.connected) {
      throw new Error("Peer not connected");
    }
    this.peer.send(JSON.stringify({ type: "message", content: message }));
  }

  onMessage(callback: (message: string) => void) {
    this.onMessageCallback = callback;
  }

  onConnected(callback: () => void) {
    this.onConnectedCallback = callback;
  }

  onSignal(callback: (data: SignalingData) => void) {
    this.onSignalCallback = callback;
  }

  isConnected(): boolean {
    return this.peer?.connected ?? false;
  }

  hasSharedKey(): boolean {
    return this.sharedKey !== null;
  }

  getSharedKey(): CryptoKey | null {
    return this.sharedKey;
  }

  destroy() {
    this.peer?.destroy();
  }
}
