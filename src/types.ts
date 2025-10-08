export interface Question {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  category: "tech" | "general" | "party";
  difficulty: 0 | 1 | 2; // 0: Easy, 1: Medium, 2: Hard
  timeLimit: number; // in seconds
}

export interface GameSession {
  sessionId: string;
  roomCode: string;
  host: string;
  questions: Question[];
  players: Map<string, PlayerInfo>;
  currentQuestionIndex: number;
  status: "lobby" | "active" | "ended";
  maxPlayers: number;
  questionDuration: number;
  createdAt: number;
}

export interface PlayerInfo {
  address: string;
  displayName: string;
  socketId: string;
  joinedAt: number;
}
