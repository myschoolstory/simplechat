declare global {
  interface Window {
    RTCPeerConnection: typeof RTCPeerConnection;
    WebSocket: typeof WebSocket;
  }
}

export {};
