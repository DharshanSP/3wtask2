import React, { useState } from "react";
import { apiRequest } from "../api";
import BrandMark from "./BrandMark";

function AuthPage({ onAuth, onBack }) {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    const cleanName = username.trim();
    if (!cleanName) {
      setError("Please enter a username");
      return;
    }
    if (mode !== "guest" && password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setLoading(true);
    try {
      let data;
      if (mode === "login") {
        data = await apiRequest("/api/auth/login", {
          method: "POST",
          body: { username: cleanName, password },
        });
      } else if (mode === "register") {
        data = await apiRequest("/api/auth/register", {
          method: "POST",
          body: { username: cleanName, password },
        });
      } else {
        data = await apiRequest("/api/auth/guest", {
          method: "POST",
          body: { username: cleanName },
        });
      }
      onAuth(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        {onBack && (
          <button type="button" className="auth-back" onClick={onBack}>
            <span aria-hidden="true">&#8592;</span> Back to home
          </button>
        )}
        <div className="auth-brand">
          <BrandMark />
          <div>
            <h1>Chatter</h1>
            <p>Real-time rooms, direct messages and presence.</p>
          </div>
        </div>

        <div className="auth-tabs" role="tablist">
          {["login", "register", "guest"].map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={mode === tab}
              className={mode === tab ? "auth-tab active" : "auth-tab"}
              onClick={() => switchMode(tab)}
            >
              {tab === "login" ? "Login" : tab === "register" ? "Register" : "Guest"}
            </button>
          ))}
        </div>

        <form className="auth-form" onSubmit={submit}>
          <label htmlFor="username">Username</label>
          <input
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            placeholder="e.g. dharshan_07"
            value={username}
            maxLength={20}
            onChange={(event) => setUsername(event.target.value)}
            disabled={loading}
          />

          {mode !== "guest" && (
            <>
              <label htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                placeholder="At least 6 characters"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={loading}
              />
            </>
          )}

          {mode === "guest" && (
            <p className="auth-hint">
              Guest mode creates a temporary account with no password. Pick a unique username.
            </p>
          )}

          {error && <div className="form-error">{error}</div>}

          <button type="submit" className="primary-btn" disabled={loading}>
            {loading
              ? "Please wait..."
              : mode === "login"
              ? "Login"
              : mode === "register"
              ? "Create account"
              : "Continue as guest"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default AuthPage;
