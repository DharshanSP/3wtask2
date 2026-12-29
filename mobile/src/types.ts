export interface User {
  id: string;
  username: string;
  isGuest: boolean;
}

export interface Member {
  _id: string;
  username: string;
  isGuest: boolean;
}

export interface Message {
  _id: string;
  room: string;
  sender: Member | null;
  text: string;
  createdAt: string;
}

export interface Room {
  _id: string;
  name: string;
  type: "group" | "dm";
  members: Member[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  lastMessage?: Message;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface OnlineUser {
  id: string;
  username: string;
}

export interface AckResponse {
  ok: boolean;
  error?: string;
  room?: Room;
  message?: Message;
}
