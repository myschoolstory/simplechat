import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ roomId: string }> }
) {
  const { roomId } = await params;
  const workerUrl = process.env.WORKER_URL || "http://localhost:8787";
  const { searchParams } = new URL(request.url);
  const lastSeen = searchParams.get("lastSeen") || "";

  try {
    const url = `${workerUrl}/api/rooms/${roomId}/messages${
      lastSeen ? `?lastSeen=${lastSeen}` : ""
    }`;

    const response = await fetch(url);
    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Error getting messages:", error);
    return NextResponse.json({ error: "Failed to get messages" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ roomId: string }> }
) {
  const { roomId } = await params;
  const workerUrl = process.env.WORKER_URL || "http://localhost:8787";

  try {
    const body = await request.json();

    const response = await fetch(`${workerUrl}/api/rooms/${roomId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Error sending message:", error);
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}
