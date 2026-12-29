import React, { useState } from "react";

function MessageInput({ onSend, onTyping, disabled }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setError("Message cannot be empty");
      return;
    }
    if (disabled) return;

    setError("");
    setSending(true);
    try {
      await onSend(trimmed);
      setText("");
      onTyping(false);
    } catch (err) {
      setError(err.message || "Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const handleChange = (event) => {
    const value = event.target.value;
    setText(value);
    if (error) setError("");
    onTyping(value.trim().length > 0);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit(event);
    }
  };

  return (
    <form className="message-input-form" onSubmit={submit}>
      {error && <div className="input-error">{error}</div>}
      <div className="message-input-row">
        <textarea
          rows={1}
          placeholder={disabled ? "Connecting..." : "Type a message"}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          maxLength={2000}
          disabled={disabled || sending}
        />
        <button type="submit" className="send-btn" disabled={disabled || sending || !text.trim()}>
          Send
        </button>
      </div>
    </form>
  );
}

export default MessageInput;
