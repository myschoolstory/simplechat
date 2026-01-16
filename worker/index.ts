interface Message {
  id: string;
  encryptedData: string;
  iv: string;
  timestamp: number;
  senderId: string;
}

interface RoomData {
  id: string;
  createdAt: number;
  messages: Message[];
  expiresAt: number;
}

export interface Env {
  CHAT_ROOMS: KVNamespace;
  TURN_URL?: string;
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }

    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Content-Type": "application/json",
    };

    try {
      if (path === "/api/rooms" && request.method === "POST") {
        const roomId = crypto.randomUUID();
        const roomData: RoomData = {
          id: roomId,
          createdAt: Date.now(),
          messages: [],
          expiresAt: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
        };

        await env.CHAT_ROOMS.put(`room:${roomId}`, JSON.stringify(roomData), {
          expirationTtl: 86400, // 24 hours
        });

        return new Response(JSON.stringify({ roomId }), { headers: corsHeaders });
      }

      if (path.match(/^\/api\/rooms\/[^\/]+$/) && request.method === "GET") {
        const roomId = path.split("/").pop();
        if (!roomId) {
          return new Response(JSON.stringify({ error: "Invalid room ID" }), {
            status: 400,
            headers: corsHeaders,
          });
        }

        const roomData = await env.CHAT_ROOMS.get<RoomData>(`room:${roomId}`, "json");
        if (!roomData) {
          return new Response(JSON.stringify({ error: "Room not found" }), {
            status: 404,
            headers: corsHeaders,
          });
        }

        return new Response(JSON.stringify({
          roomId: roomData.id,
          createdAt: roomData.createdAt,
          expiresAt: roomData.expiresAt,
        }), { headers: corsHeaders });
      }

      if (path.match(/^\/api\/rooms\/[^\/]+\/messages$/) && request.method === "POST") {
        const roomId = path.split("/").slice(-2)[0];
        if (!roomId) {
          return new Response(JSON.stringify({ error: "Invalid room ID" }), {
            status: 400,
            headers: corsHeaders,
          });
        }

        const roomData = await env.CHAT_ROOMS.get<RoomData>(`room:${roomId}`, "json");
        if (!roomData) {
          return new Response(JSON.stringify({ error: "Room not found" }), {
            status: 404,
            headers: corsHeaders,
          });
        }

        const body = await request.json() as { encryptedData: string; iv: string; senderId: string };
        const message: Message = {
          id: crypto.randomUUID(),
          encryptedData: body.encryptedData,
          iv: body.iv,
          timestamp: Date.now(),
          senderId: body.senderId,
        };

        roomData.messages.push(message);
        await env.CHAT_ROOMS.put(`room:${roomId}`, JSON.stringify(roomData));

        return new Response(JSON.stringify({ messageId: message.id }), { headers: corsHeaders });
      }

      if (path.match(/^\/api\/rooms\/[^\/]+\/messages$/) && request.method === "GET") {
        const roomId = path.split("/").slice(-2)[0];
        if (!roomId) {
          return new Response(JSON.stringify({ error: "Invalid room ID" }), {
            status: 400,
            headers: corsHeaders,
          });
        }

        const roomData = await env.CHAT_ROOMS.get<RoomData>(`room:${roomId}`, "json");
        if (!roomData) {
          return new Response(JSON.stringify({ error: "Room not found" }), {
            status: 404,
            headers: corsHeaders,
          });
        }

        const lastSeen = url.searchParams.get("lastSeen");
        let messages = roomData.messages;

        if (lastSeen) {
          const lastSeenTime = parseInt(lastSeen);
          messages = messages.filter((m: Message) => m.timestamp > lastSeenTime);
        }

        return new Response(JSON.stringify({ messages }), { headers: corsHeaders });
      }

      if (path === "/api/turn-config" && request.method === "GET") {
        return new Response(JSON.stringify({
          urls: env.TURN_URL || "turn:global.turn.twilio.com:3478?transport=udp",
        }), { headers: corsHeaders });
      }

      return new Response(JSON.stringify({ error: "Not found" }), {
        status: 404,
        headers: corsHeaders,
      });
    } catch {
      return new Response(JSON.stringify({ error: "Internal server error" }), {
        status: 500,
        headers: corsHeaders,
      });
    }
  },
};

export default worker;
