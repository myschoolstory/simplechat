"use client";

import { useState } from "react";

interface CreateRoomProps {
  onCreateRoom: (roomId: string) => void;
  onJoinRoom: (roomId: string) => void;
}

export default function CreateRoom({ onCreateRoom, onJoinRoom }: CreateRoomProps) {
  const [joinRoomId, setJoinRoomId] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [newRoomId, setNewRoomId] = useState<string | null>(null);
  const [showJoinForm, setShowJoinForm] = useState(false);

  const handleCreate = async () => {
    setIsCreating(true);
    try {
      const response = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        throw new Error("Failed to create room");
      }

      const data = await response.json();
      setNewRoomId(data.roomId);
    } catch (error) {
      console.error("Error creating room:", error);
      alert("Failed to create room. Please try again.");
    } finally {
      setIsCreating(false);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      alert("Room ID copied to clipboard!");
    } catch (error) {
      console.error("Failed to copy:", error);
    }
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (joinRoomId.trim()) {
      onJoinRoom(joinRoomId.trim());
    }
  };

  if (newRoomId) {
    return (
      <div className="w-full max-w-md">
        <div className="bg-zinc-100 dark:bg-zinc-900 rounded-lg p-6">
          <h2 className="text-xl font-semibold text-black dark:text-zinc-50 mb-4">
            Room Created Successfully!
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 mb-4">
            Share this Room ID with the other person to start chatting securely.
          </p>

          <div className="bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-lg p-4 mb-4">
            <p className="text-sm text-zinc-500 dark:text-zinc-500 mb-2">Room ID:</p>
            <code className="text-lg font-mono text-black dark:text-zinc-50 break-all">
              {newRoomId}
            </code>
          </div>

          <div className="flex gap-2 mb-4">
            <button
              onClick={() => copyToClipboard(newRoomId)}
              className="flex-1 bg-black text-white dark:bg-white dark:text-black px-4 py-2 rounded-lg hover:opacity-90 transition"
            >
              Copy Room ID
            </button>
            <button
              onClick={() => onCreateRoom(newRoomId)}
              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
            >
              Enter Room
            </button>
          </div>

          <button
            onClick={() => {
              setNewRoomId(null);
            }}
            className="w-full text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-zinc-50 transition"
          >
            Create Another Room
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md">
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setShowJoinForm(false)}
          className={`flex-1 py-2 px-4 rounded-lg transition ${
            !showJoinForm
              ? "bg-black text-white dark:bg-white dark:text-black"
              : "bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
          }`}
        >
          Create Room
        </button>
        <button
          onClick={() => setShowJoinForm(true)}
          className={`flex-1 py-2 px-4 rounded-lg transition ${
            showJoinForm
              ? "bg-black text-white dark:bg-white dark:text-black"
              : "bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
          }`}
        >
          Join Room
        </button>
      </div>

      {!showJoinForm ? (
        <div className="bg-zinc-100 dark:bg-zinc-900 rounded-lg p-6">
          <h2 className="text-xl font-semibold text-black dark:text-zinc-50 mb-4">
            Create a New Secure Room
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 mb-6">
            Create a temporary chat room with end-to-end encryption. Share the Room ID
            with another person to start chatting securely.
          </p>

          <button
            onClick={handleCreate}
            disabled={isCreating}
            className="w-full bg-black text-white dark:bg-white dark:text-black py-3 px-4 rounded-lg hover:opacity-90 transition disabled:opacity-50"
          >
            {isCreating ? "Creating..." : "Create Secure Room"}
          </button>

          <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <h3 className="font-semibold text-blue-900 dark:text-blue-300 mb-2">
              How it works:
            </h3>
            <ul className="text-sm text-blue-800 dark:text-blue-400 space-y-1">
              <li>1. We create a unique encryption key pair</li>
              <li>2. Exchange keys securely via P2P connection</li>
              <li>3. All messages encrypted before sending to server</li>
              <li>4. Server only stores encrypted data</li>
              <li>5. Messages expire after 24 hours</li>
            </ul>
          </div>
        </div>
      ) : (
        <div className="bg-zinc-100 dark:bg-zinc-900 rounded-lg p-6">
          <h2 className="text-xl font-semibold text-black dark:text-zinc-50 mb-4">
            Join an Existing Room
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 mb-6">
            Enter the Room ID shared with you to join the secure chat.
          </p>

          <form onSubmit={handleJoin}>
            <div className="mb-4">
              <label
                htmlFor="roomId"
                className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2"
              >
                Room ID
              </label>
              <input
                type="text"
                id="roomId"
                value={joinRoomId}
                onChange={(e) => setJoinRoomId(e.target.value)}
                placeholder="Enter the Room ID"
                className="w-full px-4 py-3 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-black text-black dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <button
              type="submit"
              disabled={!joinRoomId.trim()}
              className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Join Room
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
