// Funções utilitárias do aplicativo
import { Dimensions, Platform } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export { SCREEN_WIDTH, SCREEN_HEIGHT };

// Formatar número (ex: 1000 -> 1K, 1000000 -> 1M)
export const formatNumber = (num) => {
  if (!num) return '0';
  if (num >= 1000000) return (num / 1000000).toFixed(1).replace('.0', '') + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1).replace('.0', '') + 'K';
  return num.toString();
};

// Formatar tempo relativo (ex: "2h atrás", "3d atrás")
export const formatTimeAgo = (dateString) => {
  if (!dateString) return '';
  const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
  const now = new Date();
  const diffMs = now - date;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);
  const diffWeek = Math.floor(diffDay / 7);

  if (diffSec < 60) return 'agora';
  if (diffMin < 60) return `${diffMin}min`;
  if (diffHour < 24) return `${diffHour}h`;
  if (diffDay < 7) return `${diffDay}d`;
  if (diffWeek < 4) return `${diffWeek}sem`;
  return date.toLocaleDateString('pt-BR');
};

// Validar email
export const isValidEmail = (email) => {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
};

// Validar senha (mínimo 6 caracteres)
export const isValidPassword = (password) => {
  return password && password.length >= 6;
};

// Validar username
export const isValidUsername = (username) => {
  const regex = /^[a-zA-Z0-9._]{3,30}$/;
  return regex.test(username);
};

// Gerar ID único
export const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

// Truncar texto
export const truncateText = (text, maxLength = 100) => {
  if (!text || text.length <= maxLength) return text;
  return text.substr(0, maxLength) + '...';
};

// Verificar se é iOS
export const isIOS = Platform.OS === 'ios';
export const isAndroid = Platform.OS === 'android';

// Obter iniciais do nome
export const getInitials = (name) => {
  if (!name) return '?';
  const parts = name.split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name[0].toUpperCase();
};

// Verificar resultado do jogo da velha
export const checkWinner = (board) => {
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // linhas
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // colunas
    [0, 4, 8], [2, 4, 6],            // diagonais
  ];

  for (const [a, b, c] of lines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line: [a, b, c] };
    }
  }

  if (board.every((cell) => cell !== '')) {
    return { winner: 'draw', line: [] };
  }

  return null;
};

// IA do Jogo da Velha - Minimax
export const getAIMove = (board, difficulty) => {
  const emptySquares = board.reduce((acc, val, idx) => {
    if (val === '') acc.push(idx);
    return acc;
  }, []);

  if (emptySquares.length === 0) return -1;

  // Fácil: jogada aleatória
  if (difficulty === 'easy') {
    return emptySquares[Math.floor(Math.random() * emptySquares.length)];
  }

  // Médio: 50% chance de jogada ótima, 50% aleatória
  if (difficulty === 'medium') {
    if (Math.random() < 0.5) {
      return emptySquares[Math.floor(Math.random() * emptySquares.length)];
    }
  }

  // Difícil: Minimax (jogada ótima)
  return minimax(board, 'O', 'O').index;
};

const minimax = (board, player, aiSymbol) => {
  const humanSymbol = aiSymbol === 'O' ? 'X' : 'O';
  const emptySquares = board.reduce((acc, val, idx) => {
    if (val === '') acc.push(idx);
    return acc;
  }, []);

  const result = checkWinner(board);
  if (result) {
    if (result.winner === aiSymbol) return { score: 10 };
    if (result.winner === humanSymbol) return { score: -10 };
    if (result.winner === 'draw') return { score: 0 };
  }

  if (emptySquares.length === 0) return { score: 0 };

  const moves = [];

  for (const idx of emptySquares) {
    const newBoard = [...board];
    newBoard[idx] = player;

    const result = minimax(
      newBoard,
      player === aiSymbol ? humanSymbol : aiSymbol,
      aiSymbol
    );

    moves.push({ index: idx, score: result.score });
  }

  let bestMove;
  if (player === aiSymbol) {
    let bestScore = -Infinity;
    for (const move of moves) {
      if (move.score > bestScore) {
        bestScore = move.score;
        bestMove = move;
      }
    }
  } else {
    let bestScore = Infinity;
    for (const move of moves) {
      if (move.score < bestScore) {
        bestScore = move.score;
        bestMove = move;
      }
    }
  }

  return bestMove;
};
