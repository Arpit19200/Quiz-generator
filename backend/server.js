const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');

const Room = require('./models/Room');
const { fetchQuestions } = require('./services/questionFetcher');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Connect to MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/quizapp').then(() => {
  console.log('Connected to MongoDB locally');
}).catch(err => {
  console.error('Failed to connect to MongoDB', err);
});

const generateRoomCode = () => Math.floor(100000 + Math.random() * 900000).toString();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('create_room', async ({ numQuestions, category, timeLimit }, callback) => {
    try {
      const roomCode = generateRoomCode();
      const questions = await fetchQuestions(numQuestions || 10, category, timeLimit || 15);
      
      const newRoom = new Room({
        roomCode,
        hostId: socket.id,
        questions
      });
      await newRoom.save();

      socket.join(roomCode);
      if(callback) callback({ success: true, roomCode });
    } catch (error) {
      console.error(error);
      if(callback) callback({ success: false, error: 'Failed to create room' });
    }
  });

  socket.on('join_room', async ({ roomCode, name }, callback) => {
    try {
      const room = await Room.findOne({ roomCode, status: 'waiting' });
      if (!room) {
        if(callback) return callback({ success: false, error: 'Room not found or already started' });
      }

      if (room.players.some(p => p.name === name)) {
        if(callback) return callback({ success: false, error: 'Name already taken in this room' });
      }

      const player = { name, socketId: socket.id, score: 0 };
      room.players.push(player);
      await room.save();

      socket.join(roomCode);
      
      io.to(roomCode).emit('player_joined', room.players);
      
      if(callback) callback({ success: true, room });
    } catch (error) {
      console.error(error);
      if(callback) callback({ success: false, error: 'Failed to join room' });
    }
  });

  socket.on('start_quiz', async ({ roomCode }) => {
    const room = await Room.findOne({ roomCode, hostId: socket.id });
    if (room) {
      room.status = 'playing';
      room.currentQuestionIndex = 0;
      room.questionStartTime = new Date();
      await room.save();

      const q = room.questions[0];
      io.to(roomCode).emit('question_started', {
        question: q.question,
        options: q.options,
        timeLimit: q.timeLimit,
        index: 0,
        total: room.questions.length
      });

      startQuestionTimer(roomCode, q.timeLimit, 0);
    }
  });

  socket.on('submit_answer', async ({ roomCode, answer }) => {
    const room = await Room.findOne({ roomCode });
    if (!room || room.status !== 'playing') return;

    const player = room.players.find(p => p.socketId === socket.id);
    if (!player || player.hasAnsweredCurrent) return;

    const currentQ = room.questions[room.currentQuestionIndex];
    player.hasAnsweredCurrent = true;

    if (answer === currentQ.correctAnswer) {
      const timeElapsed = (new Date() - room.questionStartTime) / 1000;
      const timeLeft = Math.max(0, currentQ.timeLimit - timeElapsed);
      const points = Math.round((timeLeft / currentQ.timeLimit) * 1000);
      player.score += points;
    }

    await room.save();

    if (room.players.every(p => p.hasAnsweredCurrent)) {
      endQuestion(roomCode, room.currentQuestionIndex);
    }
  });

  socket.on('next_question', async ({ roomCode }) => {
    const room = await Room.findOne({ roomCode, hostId: socket.id });
    if (!room) return;

    room.currentQuestionIndex += 1;
    
    if (room.currentQuestionIndex >= room.questions.length) {
      room.status = 'finished';
      await room.save();
      // Sort leaderboard descending
      const finalLeaderboard = room.players.map(p => ({ name: p.name, score: p.score })).sort((a,b) => b.score - a.score);
      io.to(roomCode).emit('quiz_finished', finalLeaderboard);
    } else {
      room.players.forEach(p => p.hasAnsweredCurrent = false);
      room.questionStartTime = new Date();
      await room.save();

      const q = room.questions[room.currentQuestionIndex];
      io.to(roomCode).emit('question_started', {
        question: q.question,
        options: q.options,
        timeLimit: q.timeLimit,
        index: room.currentQuestionIndex,
        total: room.questions.length
      });

      startQuestionTimer(roomCode, q.timeLimit, room.currentQuestionIndex);
    }
  });

  socket.on('disconnect', async () => {
    console.log('User disconnected:', socket.id);
    // basic handling could go here
  });
});

const timers = {};

function startQuestionTimer(roomCode, duration, questionIndex) {
  if (timers[roomCode]) clearTimeout(timers[roomCode]);
  
  timers[roomCode] = setTimeout(() => {
    endQuestion(roomCode, questionIndex);
  }, duration * 1000);
}

async function endQuestion(roomCode, questionIndex) {
  if (timers[roomCode]) clearTimeout(timers[roomCode]);
  
  const room = await Room.findOne({ roomCode });
  if (room && room.currentQuestionIndex === questionIndex) {
    const currentQ = room.questions[questionIndex];
    const leaderboard = room.players.map(p => ({ name: p.name, score: p.score })).sort((a,b) => b.score - a.score);
    
    io.to(roomCode).emit('question_ended', {
      correctAnswer: currentQ.correctAnswer,
      leaderboard
    });
  }
}

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
