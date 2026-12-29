import React from "react";
import { APK_DOWNLOAD_URL, GITHUB_REPO_URL } from "../config";
import "./LandingPage.css";

function FeatureIcon({ name }) {
  const paths = {
    bolt: "M13 2 4 14h6l-1 8 9-12h-6l1-8Z",
    rooms: "M4 5h16v11H8l-4 3V5Z",
    dm: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12Z",
    users:
      "M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM22 19v-1a4 4 0 0 0-3-3.9M16 3.2a3.5 3.5 0 0 1 0 6.6",
    typing:
      "M4 5h16v11H8l-4 3V5ZM8 10h.01M12 10h.01M16 10h.01",
    history:
      "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2",
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

function LandingPage({ onOpenChat }) {
  return (
    <div className="landing">
      <nav className="landing-nav">
        <a className="landing-brand" href="#top">
          <span className="brand-mark small">C</span>
          <span>Chatter</span>
        </a>
        <div className="landing-links">
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
          <a href="#download">Android APK</a>
          <a href={GITHUB_REPO_URL} target="_blank" rel="noreferrer">
            GitHub
          </a>
        </div>
        <button type="button" className="nav-cta" onClick={onOpenChat}>
          Open Chat
        </button>
      </nav>

      <header className="hero" id="top">
        <div className="hero-glow hero-glow-one" />
        <div className="hero-glow hero-glow-two" />
        <div className="hero-content">
          <div className="hero-badge">
            <span className="pulse-dot" />
            Real-time chat for web and Android
          </div>
          <h1>
            Conversations that feel <span className="gradient-text">instant.</span>
          </h1>
          <p className="hero-subtitle">
            Join rooms, start direct messages, see who is online, and never lose a
            message. Chatter keeps everyone in sync with live Socket.io updates and
            persistent chat history.
          </p>
          <div className="hero-actions">
            <button type="button" className="hero-primary" onClick={onOpenChat}>
              Open Web Chat
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
            <a
              className="hero-secondary"
              href={APK_DOWNLOAD_URL}
              download="ChatMobile-release.apk"
              target="_blank"
              rel="noreferrer"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3v12M7 10l5 5 5-5M4 21h16" />
              </svg>
              Download Android APK
            </a>
          </div>
          <div className="hero-meta">
            <span>Free to use</span>
            <span className="meta-sep" />
            <span>Guest mode available</span>
            <span className="meta-sep" />
            <span>APK v1.0 - 56 MB</span>
          </div>
        </div>

        <div className="hero-visual" aria-hidden="true">
          <div className="float-card float-card-top">
            <span className="float-dot" />
            3 people online
          </div>
          <div className="float-card float-card-bottom">
            <span className="typing-dots">
              <span />
              <span />
              <span />
            </span>
            Aisha is typing
          </div>
          <div className="phone">
            <div className="phone-notch" />
            <div className="phone-screen">
              <div className="mock-header">
                <div className="mock-back">‹</div>
                <div className="mock-avatar">DS</div>
                <div>
                  <div className="mock-title">Design Squad</div>
                  <div className="mock-subtitle">3 online</div>
                </div>
              </div>
              <div className="mock-chat">
                <div className="mock-bubble other">
                  <span className="mock-name">Aisha</span>
                  Hey team, the new chat UI is live!
                  <span className="mock-time">10:42</span>
                </div>
                <div className="mock-bubble own">
                  Just tried it on Android too, super smooth.
                  <span className="mock-time">10:43</span>
                </div>
                <div className="mock-bubble other">
                  <span className="mock-name">Rahul</span>
                  Joining the room now.
                  <span className="mock-time">10:43</span>
                </div>
                <div className="mock-bubble own">
                  Great, let us test direct messages next.
                  <span className="mock-time">10:44</span>
                </div>
              </div>
              <div className="mock-input">
                <span>Type a message</span>
                <div className="mock-send">Send</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <section className="stats-strip">
        <div>
          <strong>Socket.io</strong>
          <span>Instant delivery</span>
        </div>
        <div>
          <strong>MongoDB</strong>
          <span>Persistent history</span>
        </div>
        <div>
          <strong>Rooms + DMs</strong>
          <span>Group or 1-to-1</span>
        </div>
        <div>
          <strong>Web + Android</strong>
          <span>Same chat experience</span>
        </div>
      </section>

      <section className="landing-section" id="features">
        <div className="section-heading">
          <span className="eyebrow">Everything you need</span>
          <h2>Chat features that just work</h2>
          <p>
            Built for quick conversations without the clutter. No setup, no noise,
            just real-time messaging.
          </p>
        </div>
        <div className="feature-grid">
          {[
            {
              icon: "bolt",
              title: "Real-time messaging",
              text: "Messages arrive instantly for everyone in the room through Socket.io broadcasts.",
            },
            {
              icon: "rooms",
              title: "Multiple chat rooms",
              text: "Create independent rooms for teams, projects or topics and switch between them freely.",
            },
            {
              icon: "dm",
              title: "Direct messages",
              text: "Start private 1-to-1 conversations with any registered user or guest.",
            },
            {
              icon: "users",
              title: "Online presence",
              text: "See exactly who is active in the current room with a live online users list.",
            },
            {
              icon: "typing",
              title: "Typing indicator",
              text: "Know when someone is composing a reply before the message even lands.",
            },
            {
              icon: "history",
              title: "Chat history",
              text: "Every message is stored in MongoDB and loaded automatically when you join a room.",
            },
          ].map(feature => (
            <article className="feature-card" key={feature.title}>
              <div className="feature-icon">
                <FeatureIcon name={feature.icon} />
              </div>
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-section how-section" id="how">
        <div className="section-heading">
          <span className="eyebrow">Start in seconds</span>
          <h2>How it works</h2>
        </div>
        <div className="steps-grid">
          <div className="step-card">
            <span className="step-number">01</span>
            <h3>Create an account or join as guest</h3>
            <p>Register with a username and password, or skip the form with guest mode.</p>
          </div>
          <div className="step-card">
            <span className="step-number">02</span>
            <h3>Pick a room or start a DM</h3>
            <p>Create a new room, join an existing one, or open a private chat from People.</p>
          </div>
          <div className="step-card">
            <span className="step-number">03</span>
            <h3>Chat in real time</h3>
            <p>Send messages, watch typing indicators, and see online users update live.</p>
          </div>
        </div>
      </section>

      <section className="download-section" id="download">
        <div className="download-card">
          <div className="download-copy">
            <span className="eyebrow">Android app</span>
            <h2>Take Chatter anywhere with the Android APK</h2>
            <p>
              The React Native app mirrors the web experience: rooms, direct
              messages, live messages, online users, typing indicators and chat
              history. Download the standalone release APK and install it on any
              Android 7.0+ device.
            </p>
            <div className="download-actions">
              <a
                className="hero-primary"
                href={APK_DOWNLOAD_URL}
                download="ChatMobile-release.apk"
                target="_blank"
                rel="noreferrer"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3v12M7 10l5 5 5-5M4 21h16" />
                </svg>
                Download APK (56 MB)
              </a>
              <button type="button" className="hero-secondary" onClick={onOpenChat}>
                Use web version instead
              </button>
            </div>
            <p className="download-note">
              You may need to allow installs from unknown sources on your device.
              The APK is pre-configured to connect to the live Chatter backend.
            </p>
          </div>
          <div className="download-specs">
            <div className="spec-row">
              <span>Package</span>
              <strong>com.chatmobile</strong>
            </div>
            <div className="spec-row">
              <span>Version</span>
              <strong>1.0 (release)</strong>
            </div>
            <div className="spec-row">
              <span>Requires</span>
              <strong>Android 7.0+ (API 24)</strong>
            </div>
            <div className="spec-row">
              <span>File size</span>
              <strong>~56 MB</strong>
            </div>
            <div className="spec-row">
              <span>Backend</span>
              <strong>Render + MongoDB Atlas</strong>
            </div>
            <a
              className="spec-link"
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
            >
              View source on GitHub
            </a>
          </div>
        </div>
      </section>

      <section className="tech-section">
        <span className="eyebrow">Powered by</span>
        <div className="tech-pills">
          {["React", "Node.js", "Express", "Socket.io", "MongoDB", "React Native"].map(
            tech => (
              <span className="tech-pill" key={tech}>
                {tech}
              </span>
            )
          )}
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-brand">
          <span className="brand-mark small">C</span>
          <span>Chatter</span>
        </div>
        <p>Real-time chat built with React, Node.js, Socket.io and MongoDB.</p>
        <div className="footer-links">
          <button type="button" className="link-btn" onClick={onOpenChat}>
            Open Chat
          </button>
          <a href={APK_DOWNLOAD_URL} download="ChatMobile-release.apk" target="_blank" rel="noreferrer">
            Download APK
          </a>
          <a href={GITHUB_REPO_URL} target="_blank" rel="noreferrer">
            GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
