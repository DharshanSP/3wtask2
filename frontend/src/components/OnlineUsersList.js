import React from "react";
import { avatarHue } from "../utils";

function OnlineUsersList({ users, currentUserId }) {
  return (
    <div className="online-list">
      <div className="panel-title">
        <span>Online</span>
        <span className="count-badge">{users.length}</span>
      </div>
      {users.length === 0 ? (
        <p className="muted-text">No one else is here yet.</p>
      ) : (
        <ul>
          {users.map((user) => (
            <li key={user.id} className="online-user">
              <span
                className="avatar avatar-small"
                style={{ backgroundColor: `hsl(${avatarHue(user.username)} 55% 42%)` }}
              >
                {user.username.slice(0, 1).toUpperCase()}
              </span>
              <span className="online-name">
                {user.username}
                {String(user.id) === String(currentUserId) ? " (you)" : ""}
              </span>
              <span className="online-dot" aria-label="online" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default OnlineUsersList;
