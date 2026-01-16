import { NextResponse } from "next/server";

export async function POST() {
  const workerUrl = process.env.WORKER_URL || "http://localhost:8787";

  try {
    const response = await fetch(`${workerUrl}/api/rooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });

    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Error creating room:", error);
    return NextResponse.json({ error: "Failed to create room" }, { status: 500 });
  }
}
