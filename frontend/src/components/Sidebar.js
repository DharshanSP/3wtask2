import React, { useState } from "react";
import {
  avatarHue,
  getOtherMember,
  roomDisplayName,
  roomInitials,
} from "../utils";

function Sidebar({
  user,
  rooms,
  users,
  activeRoomId,
  status,
  onSelectRoom,
  onCreateRoom,
  onStartDm,
  onLogout,
  onRefresh,
}) {
  const [tab, setTab] = useState("rooms");
  const [roomName, setRoomName] = useState("");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");

  const handleCreate = async (event) => {
    event.preventDefault();
    const name = roomName.trim();
    if (!name) {
      setFormError("Enter a room name");
      return;
    }
    setFormError("");
    setCreating(true);
    try {
      await onCreateRoom(name);
      setRoomName("");
    } catch (err) {
      setFormError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleDm = async (userId) => {
    setFormError("");
    try {
      await onStartDm(userId);
      setTab("rooms");
    } catch (err) {
      setFormError(err.message);
    }
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-user">
        <span
          className="avatar"
          style={{ backgroundColor: `hsl(${avatarHue(user.username)} 55% 42%)` }}
        >
          {user.username.slice(0, 1).toUpperCase()}
        </span>
        <div className="sidebar-user-info">
          <strong>{user.username}</strong>
          <span>
            <span className={status === "online" ? "online-dot" : "online-dot offline"} />
            {user.isGuest ? "Guest" : "Member"} - {status === "online" ? "online" : status}
          </span>
        </div>
        <button type="button" className="ghost-btn" onClick={onLogout}>
          Logout
        </button>
      </div>

      <div className="sidebar-tabs">
        <button
          type="button"
          className={tab === "rooms" ? "sidebar-tab active" : "sidebar-tab"}
          onClick={() => setTab("rooms")}
        >
          Rooms
        </button>
        <button
          type="button"
          className={tab === "people" ? "sidebar-tab active" : "sidebar-tab"}
          onClick={() => {
            setTab("people");
            onRefresh();
          }}
        >
          People
        </button>
      </div>

      {formError && <div className="form-error sidebar-error">{formError}</div>}

      {tab === "rooms" ? (
        <div className="sidebar-section">
          <form className="create-room-form" onSubmit={handleCreate}>
            <input
              type="text"
              placeholder="New room name"
              value={roomName}
              maxLength={40}
              onChange={(event) => setRoomName(event.target.value)}
              disabled={creating}
            />
            <button type="submit" className="primary-btn small" disabled={creating}>
              {creating ? "..." : "Create"}
            </button>
          </form>

          <div className="list-header">
            <span>Chat rooms</span>
            <button type="button" className="link-btn" onClick={onRefresh}>
              Refresh
            </button>
          </div>

          <ul className="room-list">
            {rooms.length === 0 && <li className="muted-text">No rooms yet. Create one above.</li>}
            {rooms.map((room) => {
              const name = roomDisplayName(room, user.id);
              const isActive = room._id === activeRoomId;
              const preview = room.lastMessage
                ? `${room.lastMessage.sender?.username || "Someone"}: ${room.lastMessage.text}`
                : room.type === "dm"
                ? "Direct message"
                : `${(room.members || []).length} member${
                    (room.members || []).length === 1 ? "" : "s"
                  }`;
              return (
                <li key={room._id}>
                  <button
                    type="button"
                    className={isActive ? "room-item active" : "room-item"}
                    onClick={() => onSelectRoom(room)}
                  >
                    <span
                      className="avatar avatar-small"
                      style={{ backgroundColor: `hsl(${avatarHue(name)} 55% 42%)` }}
                    >
                      {roomInitials(room, user.id)}
                    </span>
                    <span className="room-item-info">
                      <span className="room-item-name">
                        {name}
                        {room.type === "dm" && <span className="tag">DM</span>}
                      </span>
                      <span className="room-item-preview">{preview}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <div className="sidebar-section">
          <div className="list-header">
            <span>Online people</span>
            <button type="button" className="link-btn" onClick={onRefresh}>
              Refresh
            </button>
          </div>
          <ul className="people-list">
            {users.length === 0 && <li className="muted-text">No other users online right now.</li>}
            {users.map((person) => {
              const existingDm = rooms.find(
                (room) =>
                  room.type === "dm" &&
                  getOtherMember(room, user.id) &&
                  String(getOtherMember(room, user.id)._id) === String(person.id)
              );
              return (
                <li key={person.id} className="person-item">
                  <span
                    className="avatar avatar-small"
                    style={{ backgroundColor: `hsl(${avatarHue(person.username)} 55% 42%)` }}
                  >
                    {person.username.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="person-name">
                    {person.username}
                    {person.isGuest ? " (guest)" : ""}
                  </span>
                  <button
                    type="button"
                    className="secondary-btn small"
                    onClick={() =>
                      existingDm ? onSelectRoom(existingDm) : handleDm(person.id)
                    }
                  >
                    {existingDm ? "Open" : "Chat"}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </aside>
  );
}

export default Sidebar;
