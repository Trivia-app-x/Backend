import { GameSession, PlayerInfo, Question } from "./types";

class GameManager {
  private games: Map<string, GameSession> = new Map();
  private roomCodeToSession: Map<string, string> = new Map();

  createGame(
    sessionId: string,
    roomCode: string,
    host: string,
    maxPlayers: number,
    questionDuration: number
  ): GameSession {
    const game: GameSession = {
      sessionId,
      roomCode: roomCode.toUpperCase(),
      host,
      questions: [],
      players: new Map(),
      currentQuestionIndex: 0,
      status: "lobby",
      maxPlayers,
      questionDuration,
      createdAt: Date.now(),
    };

    this.games.set(sessionId, game);
    this.roomCodeToSession.set(roomCode.toUpperCase(), sessionId);

    console.log(`✅ Game created: ${sessionId} | Room: ${roomCode}`);
    return game;
  }

  getGameBySessionId(sessionId: string): GameSession | undefined {
    return this.games.get(sessionId);
  }

  getGameByRoomCode(roomCode: string): GameSession | undefined {
    const sessionId = this.roomCodeToSession.get(roomCode.toUpperCase());
    return sessionId ? this.games.get(sessionId) : undefined;
  }

  addPlayer(sessionId: string, player: PlayerInfo): boolean {
    const game = this.games.get(sessionId);
    if (!game) return false;

    if (game.players.size >= game.maxPlayers) {
      console.log(`❌ Game ${sessionId} is full`);
      return false;
    }

    game.players.set(player.address, player);
    console.log(`✅ Player ${player.address} joined game ${sessionId}`);
    return true;
  }

  setQuestions(sessionId: string, questions: Question[]): boolean {
    const game = this.games.get(sessionId);
    if (!game) return false;

    game.questions = questions;
    console.log(`✅ ${questions.length} questions set for game ${sessionId}`);
    return true;
  }

  startGame(sessionId: string): boolean {
    const game = this.games.get(sessionId);
    if (!game || game.status !== "lobby") return false;

    game.status = "active";
    game.currentQuestionIndex = 0;
    console.log(`🎮 Game ${sessionId} started`);
    return true;
  }

  nextQuestion(sessionId: string): number | null {
    const game = this.games.get(sessionId);
    if (!game || game.status !== "active") return null;

    game.currentQuestionIndex++;

    if (game.currentQuestionIndex >= game.questions.length) {
      game.status = "ended";
      console.log(`🏁 Game ${sessionId} ended`);
      return null;
    }

    console.log(
      `➡️ Game ${sessionId} - Question ${game.currentQuestionIndex + 1}`
    );
    return game.currentQuestionIndex;
  }

  endGame(sessionId: string): boolean {
    const game = this.games.get(sessionId);
    if (!game) return false;

    game.status = "ended";
    console.log(`🏁 Game ${sessionId} ended`);
    return true;
  }

  removeGame(sessionId: string): void {
    const game = this.games.get(sessionId);
    if (game) {
      this.roomCodeToSession.delete(game.roomCode);
      this.games.delete(sessionId);
      console.log(`🗑️ Game ${sessionId} removed`);
    }
  }

  // Cleanup old games (run periodically)
  cleanupOldGames(maxAgeMs: number = 24 * 60 * 60 * 1000): void {
    const now = Date.now();
    for (const [sessionId, game] of this.games.entries()) {
      if (now - game.createdAt > maxAgeMs) {
        this.removeGame(sessionId);
      }
    }
  }
}

export const gameManager = new GameManager();
