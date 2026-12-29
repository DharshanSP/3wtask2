import { Member, Room } from "./types";

export function getOtherMember(room: Room, currentUserId: string): Member | null {
  if (!room || !Array.isArray(room.members)) return null;
  return room.members.find(member => member._id !== currentUserId) || null;
}

export function roomDisplayName(room: Room, currentUserId: string): string {
  if (room.type === "dm") {
    const other = getOtherMember(room, currentUserId);
    return other ? other.username : "Direct message";
  }
  return room.name;
}

export function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

export function avatarColor(seed: string): string {
  let hash = 0;
  const text = String(seed || "?");
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) % 360;
  }
  return `hsl(${hash}, 55%, 42%)`;
}

export function initials(name: string): string {
  return (name || "?").slice(0, 2).toUpperCase();
}
