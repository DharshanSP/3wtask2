import { io, Socket } from "socket.io-client";
import { getApiUrl } from "./config";

export function createSocket(token: string): Socket {
  return io(getApiUrl(), {
    auth: { token },
    transports: ["websocket"],
    reconnection: true,
    reconnectionAttempts: Infinity,
  });
}
