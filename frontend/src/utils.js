export function formatTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const today = new Date();
  const sameDay =
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate();
  if (sameDay) return "Today";
  return date.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
}

export function getOtherMember(room, currentUserId) {
  if (!room || !Array.isArray(room.members)) return null;
  return room.members.find((member) => String(member._id) !== String(currentUserId)) || null;
}

export function roomDisplayName(room, currentUserId) {
  if (!room) return "";
  if (room.type === "dm") {
    const other = getOtherMember(room, currentUserId);
    return other ? other.username : "Direct message";
  }
  return room.name;
}

export function roomInitials(room, currentUserId) {
  const name = roomDisplayName(room, currentUserId);
  return name.slice(0, 2).toUpperCase();
}

export function avatarHue(seed) {
  let hash = 0;
  const text = String(seed || "?");
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) % 360;
  }
  return hash;
}
