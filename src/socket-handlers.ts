import { Server, Socket } from "socket.io";
import { gameManager } from "./game-manager";
import { questionService } from "./question-service";

export function setupSocketHandlers(io: Server) {
  io.on("connection", (socket: Socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);

    // Join game room
    socket.on(
      "game:join",
      (data: { sessionId: string; playerAddress: string }) => {
        const { sessionId, playerAddress } = data;
        const game = gameManager.getGameBySessionId(sessionId);

        if (!game) {
          socket.emit("error", { message: "Game not found" });
          return;
        }

        // Add player to game
        const player = {
          address: playerAddress,
          displayName: `Player_${playerAddress.slice(0, 6)}`,
          socketId: socket.id,
          joinedAt: Date.now(),
        };

        if (gameManager.addPlayer(sessionId, player)) {
          socket.join(sessionId);

          // Notify all players in room
          io.to(sessionId).emit("player:joined", {
            player: player,
            totalPlayers: game.players.size,
          });

          // Send current game state to new player
          socket.emit("game:state", {
            sessionId: game.sessionId,
            roomCode: game.roomCode,
            host: game.host,
            players: Array.from(game.players.values()),
            status: game.status,
            currentQuestionIndex: game.currentQuestionIndex,
          });
        } else {
          socket.emit("error", { message: "Failed to join game" });
        }
      }
    );

    // Host starts game
    socket.on(
      "game:start",
      (data: {
        sessionId: string;
        questionCount: number;
        category?: "tech" | "general" | "party" | "mixed";
      }) => {
        const { sessionId, questionCount, category } = data;
        const game = gameManager.getGameBySessionId(sessionId);

        if (!game) {
          socket.emit("error", { message: "Game not found" });
          return;
        }

        // Generate questions
        const questions = questionService.getRandomQuestions(
          questionCount,
          category
        );
        gameManager.setQuestions(sessionId, questions);
        gameManager.startGame(sessionId);

        // Broadcast to all players
        io.to(sessionId).emit("game:started", {
          sessionId,
          questions: questions, // Send all questions at once
          startTime: Date.now(),
        });

        console.log(
          `🎮 Game ${sessionId} started with ${
            questions.length
          } questions from category: ${category || "mixed"}`
        );
      }
    );

    // Host starts specific question
    socket.on(
      "question:start",
      (data: { sessionId: string; questionIndex: number }) => {
        const { sessionId, questionIndex } = data;
        const game = gameManager.getGameBySessionId(sessionId);

        if (!game || !game.questions[questionIndex]) {
          socket.emit("error", { message: "Invalid question" });
          return;
        }

        const question = game.questions[questionIndex];

        // Broadcast to all players
        io.to(sessionId).emit("question:started", {
          sessionId,
          questionIndex,
          question: {
            ...question,
            correctAnswer: undefined, // Don't send correct answer to clients
          },
          startTime: Date.now(),
        });

        console.log(
          `❓ Question ${questionIndex + 1} started for game ${sessionId}`
        );
      }
    );

    // Player submits answer
    socket.on(
      "answer:submit",
      (data: {
        sessionId: string;
        questionIndex: number;
        answer: number;
        timeTaken: number;
      }) => {
        const { sessionId, questionIndex, answer, timeTaken } = data;
        const game = gameManager.getGameBySessionId(sessionId);

        if (!game) {
          socket.emit("error", { message: "Game not found" });
          return;
        }

        const question = game.questions[questionIndex];
        const isCorrect = answer === question.correctAnswer;

        // Broadcast answer result to all players (for live leaderboard)
        io.to(sessionId).emit("answer:submitted", {
          sessionId,
          questionIndex,
          playerSocketId: socket.id,
          isCorrect,
          timeTaken,
        });

        console.log(
          `📝 Answer submitted for question ${questionIndex} in game ${sessionId}`
        );
      }
    );

    // Host ends game
    socket.on("game:end", (data: { sessionId: string }) => {
      const { sessionId } = data;
      gameManager.endGame(sessionId);

      // Broadcast to all players
      io.to(sessionId).emit("game:ended", {
        sessionId,
        endTime: Date.now(),
      });

      console.log(`🏁 Game ${sessionId} ended`);

      // Cleanup after 5 minutes
      setTimeout(() => {
        gameManager.removeGame(sessionId);
      }, 5 * 60 * 1000);
    });

    socket.on("disconnect", () => {
      console.log(`🔌 Client disconnected: ${socket.id}`);
    });
  });

  // Periodic cleanup of old games
  setInterval(() => {
    gameManager.cleanupOldGames();
  }, 60 * 60 * 1000); // Every hour
}
