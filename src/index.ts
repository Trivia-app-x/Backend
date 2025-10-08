import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import dotenv from "dotenv";
import { gameManager } from "./game-manager";
import { questionService } from "./question-service";
import { setupSocketHandlers } from "./socket-handlers";

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

app.use(cors());
app.use(express.json());

// REST API endpoints
app.post("/api/game/create", (req, res) => {
  const { sessionId, roomCode, host, maxPlayers, questionDuration } = req.body;

  const game = gameManager.createGame(
    sessionId,
    roomCode,
    host,
    maxPlayers,
    questionDuration
  );

  res.json({
    success: true,
    game: {
      sessionId: game.sessionId,
      roomCode: game.roomCode,
      host: game.host,
      maxPlayers: game.maxPlayers,
    },
  });
});

app.get("/api/game/:sessionId", (req, res) => {
  const game = gameManager.getGameBySessionId(req.params.sessionId);

  if (!game) {
    res.status(404).json({ success: false, error: "Game not found" });
    return;
  }

  res.json({
    success: true,
    game: {
      sessionId: game.sessionId,
      roomCode: game.roomCode,
      host: game.host,
      players: Array.from(game.players.values()),
      status: game.status,
      currentQuestionIndex: game.currentQuestionIndex,
      totalQuestions: game.questions.length,
    },
  });
});

app.get("/api/game/room/:roomCode", (req, res) => {
  const game = gameManager.getGameByRoomCode(req.params.roomCode);

  if (!game) {
    res.status(404).json({ success: false, error: "Game not found" });
    return;
  }

  res.json({
    success: true,
    sessionId: game.sessionId,
  });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: Date.now() });
});

// Setup WebSocket handlers
setupSocketHandlers(io);

const PORT = process.env.PORT || 3001;

httpServer.listen(PORT, () => {
  console.log(`✅ Trivia Chain Backend running on port ${PORT}`);
  console.log(`🔌 WebSocket server ready`);
});
