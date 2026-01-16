"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { P2PConnection, SignalingData } from "../lib/p2p";
import { ChatClient, ChatMessage } from "../lib/chat-client";

interface ChatRoomProps {
  roomId: string;
  onLeave: () => void;
}

export default function ChatRoom({ roomId, onLeave }: ChatRoomProps) {
  const [isInitiator, setIsInitiator] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [connectionStatus, setConnectionStatus] = useState<
    "connecting" | "awaiting_signal" | "exchanging_keys" | "ready" | "error"
  >("connecting");
  const [showSignalModal, setShowSignalModal] = useState(false);
  const [localSignal, setLocalSignal] = useState<string | null>(null);
  const [remoteSignal, setRemoteSignal] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isJoinedUser, setIsJoinedUser] = useState(false);

  const p2pRef = useRef<P2PConnection | null>(null);
  const chatClientRef = useRef<ChatClient | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const initializeChat = useCallback(async () => {
    // Check if this is a new room or joining existing
    const workerUrl = process.env.NEXT_PUBLIC_WORKER_URL || "";
    try {
      const response = await fetch(`${workerUrl}/api/rooms/${roomId}`);
      if (response.ok) {
        await response.json();
        // Room exists, we're joining
        setIsJoinedUser(true);
        setIsInitiator(false);
        setConnectionStatus("awaiting_signal");
      } else {
        // Room doesn't exist, we're creating
        setIsInitiator(true);
        const createResponse = await fetch(`${workerUrl}/api/rooms`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        });

        if (!createResponse.ok) {
          throw new Error("Failed to create room");
        }

        await createResponse.json();
        setConnectionStatus("awaiting_signal");
        initializeP2P(true);
      }
    } catch (error) {
      console.error("Error checking room:", error);
      setConnectionStatus("error");
    }
  }, [roomId]);

  useEffect(() => {
    initializeChat();
    return () => {
      p2pRef.current?.destroy();
      chatClientRef.current?.stopPolling();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initializeChat]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const createNewRoom = useCallback(async () => {
    const workerUrl = process.env.NEXT_PUBLIC_WORKER_URL || "";
    try {
      const response = await fetch(`${workerUrl}/api/rooms`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        throw new Error("Failed to create room");
      }

      await response.json();
      setIsInitiator(true);
      setConnectionStatus("awaiting_signal");
      initializeP2P(true);
    } catch (error) {
      console.error("Error creating room:", error);
      setConnectionStatus("error");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initializeP2P = useCallback((initiator: boolean) => {
    p2pRef.current = new P2PConnection(initiator);

    p2pRef.current.onSignal((data: SignalingData) => {
      setLocalSignal(JSON.stringify(data));
      setShowSignalModal(true);
    });

    p2pRef.current.onConnected(() => {
      console.log("P2P connected!");
      const sharedKey = p2pRef.current?.getSharedKey();
      if (sharedKey) {
        const workerUrl = process.env.NEXT_PUBLIC_WORKER_URL || "";
        chatClientRef.current = new ChatClient(roomId, workerUrl, sharedKey);

        chatClientRef.current.startPolling((newMessages) => {
          setMessages((prev) => [...prev, ...newMessages]);
        });

        setConnectionStatus("ready");
        setIsConnected(true);
      }
    });

    p2pRef.current.onMessage((message: string) => {
      setMessages((prev) => [...prev, {
        id: crypto.randomUUID(),
        content: message,
        timestamp: Date.now(),
        isOwn: false,
      }]);
    });

    if (initiator) {
      setConnectionStatus("awaiting_signal");
    } else {
      setConnectionStatus("connecting");
    }
  }, [roomId]);

  const handleJoinRoom = () => {
    if (!isJoinedUser) return;
    setIsInitiator(false);
    initializeP2P(false);
    setConnectionStatus("connecting");
  };

  const handleSendSignal = () => {
    if (!p2pRef.current) return;

    try {
      const signalData = JSON.parse(remoteSignal);
      p2pRef.current.sendSignal(signalData);
      setConnectionStatus("exchanging_keys");
      setShowSignalModal(false);
    } catch (error) {
      console.error("Invalid signal data:", error);
      alert("Invalid signal data. Please check and try again.");
    }
  };

  const copySignal = async () => {
    if (!localSignal) return;
    try {
      await navigator.clipboard.writeText(localSignal);
      alert("Signal copied to clipboard!");
    } catch (error) {
      console.error("Failed to copy:", error);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !chatClientRef.current) return;

    const content = newMessage.trim();
    setNewMessage("");

    try {
      await chatClientRef.current.sendMessage(content);

      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          content,
          timestamp: Date.now(),
          isOwn: true,
        },
      ]);
    } catch (error) {
      console.error("Failed to send message:", error);
      alert("Failed to send message. Please try again.");
    }
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusMessage = () => {
    switch (connectionStatus) {
      case "connecting":
        return "Connecting to peer...";
      case "awaiting_signal":
        return isInitiator
          ? "Share your signal with the other person"
          : "Paste the signal from the room creator";
      case "exchanging_keys":
        return "Exchanging encryption keys securely...";
      case "ready":
        return "Secure connection established!";
      case "error":
        return "Connection failed. Please try again.";
      default:
        return "Unknown status";
    }
  };

  return (
    <div className="w-full max-w-4xl">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold text-black dark:text-zinc-50">
          Secure Chat Room
        </h2>
        <button
          onClick={onLeave}
          className="px-4 py-2 bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded-lg hover:opacity-90 transition"
        >
          Leave Room
        </button>
      </div>

      <div className="bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden">
        <div className="p-4 bg-zinc-100 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <span className="text-sm text-zinc-600 dark:text-zinc-400">Room ID:</span>
            <code className="text-sm font-mono text-black dark:text-zinc-50 bg-zinc-200 dark:bg-zinc-800 px-2 py-1 rounded">
              {roomId}
            </code>
            <button
              onClick={() => {
                navigator.clipboard.writeText(roomId);
                alert("Room ID copied!");
              }}
              className="text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              Copy
            </button>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${
                isConnected
                  ? "bg-green-500"
                  : connectionStatus === "error"
                  ? "bg-red-500"
                  : "bg-yellow-500"
              }`}
            />
            <span className="text-sm text-zinc-600 dark:text-zinc-400">
              {getStatusMessage()}
            </span>
          </div>
        </div>

        {!isConnected && (
          <div className="p-6 bg-zinc-50 dark:bg-zinc-900/50">
            {!isJoinedUser && connectionStatus === "awaiting_signal" ? (
              <p className="text-center text-zinc-600 dark:text-zinc-400 mb-4">
                Waiting for someone to join your room. Share the Room ID above.
              </p>
            ) : isJoinedUser && connectionStatus === "awaiting_signal" && !p2pRef.current ? (
              <button
                onClick={handleJoinRoom}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition"
              >
                Connect to Room
              </button>
            ) : showSignalModal ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                    {isInitiator ? "Share this signal with the other person:" : "Paste the signal here:"}
                  </label>
                  {isInitiator && localSignal && (
                    <div className="relative">
                      <textarea
                        value={localSignal}
                        readOnly
                        className="w-full p-3 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-black dark:text-zinc-50 font-mono text-sm"
                        rows={4}
                      />
                      <button
                        onClick={copySignal}
                        className="absolute top-2 right-2 bg-black text-white dark:bg-white dark:text-black px-3 py-1 rounded text-sm hover:opacity-90"
                      >
                        Copy
                      </button>
                    </div>
                  )}
                  {!isInitiator && (
                    <textarea
                      value={remoteSignal}
                      onChange={(e) => setRemoteSignal(e.target.value)}
                      placeholder="Paste the signal data here"
                      className="w-full p-3 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-black text-black dark:text-zinc-50 font-mono text-sm"
                      rows={4}
                    />
                  )}
                </div>
                {!isInitiator && (
                  <button
                    onClick={handleSendSignal}
                    disabled={!remoteSignal.trim()}
                    className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Connect
                  </button>
                )}
              </div>
            ) : (
              <div className="text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-black dark:border-white mb-2"></div>
                <p className="text-zinc-600 dark:text-zinc-400">
                  {connectionStatus === "exchanging_keys"
                    ? "Exchanging encryption keys securely..."
                    : "Waiting for signal..."}
                </p>
              </div>
            )}
          </div>
        )}

        {isConnected && (
          <>
            <div className="h-96 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
                <div className="text-center text-zinc-400 dark:text-zinc-600 py-8">
                  No messages yet. Start the conversation!
                </div>
              ) : (
                messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.isOwn ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                        message.isOwn
                          ? "bg-blue-600 text-white"
                          : "bg-zinc-200 dark:bg-zinc-800 text-black dark:text-zinc-50"
                      }`}
                    >
                      <p className="break-words">{message.content}</p>
                      <p
                        className={`text-xs mt-1 ${
                          message.isOwn
                            ? "text-blue-200"
                            : "text-zinc-500 dark:text-zinc-400"
                        }`}
                      >
                        {formatTime(message.timestamp)}
                      </p>
                    </div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-4 bg-zinc-100 dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type your message..."
                  className="flex-1 px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-black text-black dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={!isConnected}
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim() || !isConnected}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Send
                </button>
              </form>
            </div>
          </>
        )}
      </div>

      <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
        <h3 className="font-semibold text-green-900 dark:text-green-300 mb-2">
          🔒 End-to-End Encryption Active
        </h3>
        <p className="text-sm text-green-800 dark:text-green-400">
          All messages are encrypted on your device before being sent. The server
          only stores encrypted data and cannot read your messages. The encryption
          key is exchanged securely via peer-to-peer connection.
        </p>
      </div>
    </div>
  );
}
