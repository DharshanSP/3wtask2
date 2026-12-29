import React from "react";
import { avatarHue, roomDisplayName, roomInitials } from "../utils";
import MessageList from "./MessageList";
import MessageInput from "./MessageInput";
import TypingIndicator from "./TypingIndicator";
import BrandMark from "./BrandMark";

function ChatRoom({
  room,
  currentUser,
  messages,
  onlineUsers,
  typingUsers,
  loading,
  connected,
  onSend,
  onTyping,
}) {
  if (!room) {
    return (
      <div className="no-room">
        <div className="no-room-mark">
          <BrandMark />
        </div>
        <h2>Select a room to start chatting</h2>
        <p>Create a room, pick an existing one, or start a direct message from the sidebar.</p>
      </div>
    );
  }

  const displayName = roomDisplayName(room, currentUser.id);

  return (
    <section className="chat-room">
      <header className="chat-header">
        <span
          className="avatar"
          style={{ backgroundColor: `hsl(${avatarHue(displayName)} 55% 42%)` }}
        >
          {roomInitials(room, currentUser.id)}
        </span>
        <div className="chat-header-info">
          <h2>{displayName}</h2>
          <p>
            {connected ? `${onlineUsers.length} online` : "Connecting..."}
            {room.type === "dm" ? " - direct message" : ""}
          </p>
        </div>
        <span className={connected ? "status-pill online" : "status-pill"}>
          {connected ? "Live" : "Offline"}
        </span>
      </header>

      <div className="chat-body">
        {loading ? (
          <div className="chat-loading">Loading messages...</div>
        ) : (
          <MessageList messages={messages} currentUserId={currentUser.id} roomId={room._id} />
        )}
      </div>

      <footer className="chat-footer">
        <TypingIndicator typingUsers={typingUsers} />
        <MessageInput onSend={onSend} onTyping={onTyping} disabled={!connected || loading} />
      </footer>
    </section>
  );
}

export default ChatRoom;
