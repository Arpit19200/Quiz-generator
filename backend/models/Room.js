const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema({
  name: String,
  score: { type: Number, default: 0 },
  socketId: String,
  hasAnsweredCurrent: { type: Boolean, default: false }
});

const questionSchema = new mongoose.Schema({
  question: String,
  correctAnswer: String,
  options: [String], // Shuffled options including correct and incorrect
  timeLimit: { type: Number, default: 15 } // 15 seconds default
});

const roomSchema = new mongoose.Schema({
  roomCode: { type: String, required: true, unique: true },
  hostId: { type: String, required: true },
  players: [playerSchema],
  questions: [questionSchema],
  currentQuestionIndex: { type: Number, default: -1 },
  status: { type: String, default: 'waiting' }, // waiting, playing, finished
  questionStartTime: Date,
  createdAt: { type: Date, default: Date.now, expires: 86400 } // Auto-delete after 24h
});

module.exports = mongoose.model('Room', roomSchema);
