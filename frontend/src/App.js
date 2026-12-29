import React, { useCallback, useEffect, useState } from "react";
import AuthPage from "./components/AuthPage";
import ChatApp from "./components/ChatApp";
import LandingPage from "./components/LandingPage";
import BrandMark from "./components/BrandMark";
import { apiRequest } from "./api";
import "./App.css";

const TOKEN_KEY = "chatter_token";
const USER_KEY = "chatter_user";

function readStoredAuth() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const rawUser = localStorage.getItem(USER_KEY);
    if (token && rawUser) {
      return { token, user: JSON.parse(rawUser) };
    }
  } catch (err) {
    return null;
  }
  return null;
}

function App() {
  const [auth, setAuth] = useState(readStoredAuth);
  const [checking, setChecking] = useState(Boolean(auth));
  const [showAuth, setShowAuth] = useState(false);

  useEffect(() => {
    if (!auth) {
      setChecking(false);
      return;
    }
    let cancelled = false;
    apiRequest("/api/auth/me", { token: auth.token })
      .then((data) => {
        if (cancelled) return;
        const next = { token: auth.token, user: data.user };
        localStorage.setItem(USER_KEY, JSON.stringify(data.user));
        setAuth(next);
      })
      .catch(() => {
        if (cancelled) return;
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        setAuth(null);
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [auth]);

  const handleAuth = useCallback((token, user) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    setAuth({ token, user });
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setShowAuth(false);
    setAuth(null);
  }, []);

  if (checking) {
    return (
      <div className="splash">
        <BrandMark />
        <p>Checking session...</p>
      </div>
    );
  }

  if (!auth) {
    if (!showAuth) {
      return <LandingPage onOpenChat={() => setShowAuth(true)} />;
    }
    return <AuthPage onAuth={handleAuth} onBack={() => setShowAuth(false)} />;
  }

  return <ChatApp token={auth.token} user={auth.user} onLogout={handleLogout} />;
}

export default App;
