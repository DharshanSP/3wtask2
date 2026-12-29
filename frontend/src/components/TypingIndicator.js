import React from "react";

function TypingIndicator({ typingUsers }) {
  if (!typingUsers.length) return null;

  let label;
  if (typingUsers.length === 1) {
    label = `${typingUsers[0]} is typing`;
  } else if (typingUsers.length === 2) {
    label = `${typingUsers[0]} and ${typingUsers[1]} are typing`;
  } else {
    label = "Several people are typing";
  }

  return (
    <div className="typing-indicator" aria-live="polite">
      <span className="typing-dots">
        <span />
        <span />
        <span />
      </span>
      {label}
    </div>
  );
}

export default TypingIndicator;
