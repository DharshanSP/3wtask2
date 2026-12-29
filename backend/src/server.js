require("dotenv").config();

const http = require("http");
const { Server } = require("socket.io");
const { connectDB } = require("./config/db");
const { createApp } = require("./app");
const { initSockets } = require("./sockets");

async function start() {
  const port = Number(process.env.PORT) || 5000;
  await connectDB(process.env.MONGODB_URI);

  const app = createApp();
  const server = http.createServer(app);
  const allowedOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  const io = new Server(server, {
    cors: {
      origin: allowedOrigins.length > 0 ? allowedOrigins : true,
      credentials: true,
    },
  });
  initSockets(io);

  server.listen(port, () => {
    console.log(`Chat backend listening on http://localhost:${port}`);
  });

  const shutdown = async () => {
    io.close();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5000).unref();
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

start().catch((err) => {
  console.error("Failed to start server:", err.message);
  process.exit(1);
});
