"use client";

import { useState } from "react";
import CreateRoom from "./components/CreateRoom";
import ChatRoom from "./components/ChatRoom";

export default function Home() {
  const [view, setView] = useState<"create" | "join" | "chat">("create");
  const [roomId, setRoomId] = useState<string | null>(null);

  const handleCreateRoom = (newRoomId: string) => {
    setRoomId(newRoomId);
    setView("chat");
  };

  const handleJoinRoom = (existingRoomId: string) => {
    setRoomId(existingRoomId);
    setView("chat");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex min-h-screen w-full max-w-4xl flex-col items-center justify-center gap-8 py-32 px-16 bg-white dark:bg-black">
        <div className="flex flex-col items-center text-center w-full">
          <h1 className="text-3xl font-bold tracking-tight text-black dark:text-zinc-50 mb-2">
            🔒 Secure Chat
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400 max-w-md">
            End-to-end encrypted temporary chat rooms. Messages are stored encrypted
            in the cloud, and encryption keys are exchanged via peer-to-peer connection.
          </p>
        </div>

        {view === "create" && (
          <CreateRoom
            onCreateRoom={handleCreateRoom}
            onJoinRoom={handleJoinRoom}
          />
        )}

        {view === "chat" && roomId && (
          <ChatRoom roomId={roomId} onLeave={() => setView("create")} />
        )}
      </main>
    </div>
  );
}
