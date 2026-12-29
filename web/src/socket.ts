import { io, type Socket } from "socket.io-client";
import { clerkToken } from "./clerk";

let socket: Socket | null = null;

function socketUrl() {
  return (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") || window.location.origin;
}

export async function connectChat() {
  const token = await clerkToken();
  if (!token) return null;
  if (socket?.connected) return socket;
  socket?.disconnect();
  socket = io(socketUrl(), {
    auth: { token },
    transports: ["websocket", "polling"],
  });
  return socket;
}

export function chatSocket() {
  return socket;
}

export function disconnectChat() {
  socket?.disconnect();
  socket = null;
}
