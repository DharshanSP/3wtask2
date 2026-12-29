import React, { useEffect, useRef } from "react";
import { avatarHue, formatDate, formatTime } from "../utils";

function MessageList({ messages, currentUserId, roomId }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages, roomId]);

  let lastDate = "";

  return (
    <div className="message-list">
      {messages.length === 0 ? (
        <div className="empty-chat">
          <h3>No messages yet</h3>
          <p>Say hello to start the conversation.</p>
        </div>
      ) : (
        messages.map((message) => {
          const sender = message.sender || {};
          const senderId = sender._id || message.senderId;
          const isOwn = String(senderId) === String(currentUserId);
          const dateLabel = formatDate(message.createdAt);
          const showDate = dateLabel !== lastDate;
          if (showDate) lastDate = dateLabel;

          return (
            <React.Fragment key={message._id}>
              {showDate && <div className="date-separator">{dateLabel}</div>}
              <div className={isOwn ? "message-row own" : "message-row"}>
                {!isOwn && (
                  <span
                    className="avatar avatar-small"
                    style={{ backgroundColor: `hsl(${avatarHue(sender.username)} 55% 42%)` }}
                  >
                    {(sender.username || "?").slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div className={isOwn ? "message-bubble own" : "message-bubble"}>
                  {!isOwn && <div className="message-sender">{sender.username || "Unknown"}</div>}
                  <div className="message-text">{message.text}</div>
                  <div className="message-meta">{formatTime(message.createdAt)}</div>
                </div>
              </div>
            </React.Fragment>
          );
        })
      )}
      <div ref={bottomRef} />
    </div>
  );
}

export default MessageList;
