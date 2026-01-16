import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ roomId: string }> }
) {
  const { roomId } = await params;
  const workerUrl = process.env.WORKER_URL || "http://localhost:8787";

  try {
    const response = await fetch(`${workerUrl}/api/rooms/${roomId}`);

    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Error getting room:", error);
    return NextResponse.json({ error: "Failed to get room" }, { status: 500 });
  }
}
