import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Play, ChevronRight, Trophy } from 'lucide-react';
import socket from '../socket';

export default function HostDashboard() {
  const [numQuestions, setNumQuestions] = useState(5);
  const [category, setCategory] = useState('');
  const [timeLimit, setTimeLimit] = useState(15);
  const [roomCode, setRoomCode] = useState(null);
  const [players, setPlayers] = useState([]);
  const [status, setStatus] = useState('setup'); // setup, waiting, playing, finished
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    socket.on('player_joined', (updatedPlayers) => {
      setPlayers(updatedPlayers);
    });

    socket.on('question_started', (data) => {
      setStatus('playing');
      setCurrentQuestion(data);
      setLeaderboard([]);
    });

    socket.on('question_ended', (data) => {
      setCurrentQuestion(prev => ({ ...prev, correctAnswer: data.correctAnswer }));
      setLeaderboard(data.leaderboard);
    });

    socket.on('quiz_finished', (finalLeaderboard) => {
      setStatus('finished');
      setLeaderboard(finalLeaderboard);
    });

    return () => {
      socket.off('player_joined');
      socket.off('question_started');
      socket.off('question_ended');
      socket.off('quiz_finished');
    };
  }, []);

  const createRoom = () => {
    setStatus('loading');
    socket.emit('create_room', { numQuestions, category, timeLimit }, (res) => {
      if (res.success) {
        setRoomCode(res.roomCode);
        setStatus('waiting');
      } else {
        setError(res.error);
        setStatus('setup');
      }
    });
  };

  const startQuiz = () => {
    socket.emit('start_quiz', { roomCode });
  };

  const nextQuestion = () => {
    socket.emit('next_question', { roomCode });
  };

  if (status === 'setup' || status === 'loading') {
    return (
      <div className="container animate-fade-in">
        <div className="glass-panel">
          <h2>Host Settings</h2>
          {error && <p style={{color: 'var(--danger)'}}>{error}</p>}
          <div className="input-group">
            <label>Number of Questions</label>
            <input 
              type="number" 
              className="input-field" 
              value={numQuestions} 
              onChange={e => setNumQuestions(Number(e.target.value))}
              min={1} max={50}
            />
          </div>
          <div className="input-group">
            <label>Topic / Category</label>
            <select className="input-field" value={category} onChange={e => setCategory(e.target.value)} style={{ color: 'white', backgroundColor: 'rgba(0,0,0,0.8)' }}>
              <option value="">Any Topic</option>
              <option value="9">General Knowledge</option>
              <option value="11">Film</option>
              <option value="12">Music</option>
              <option value="17">Science & Nature</option>
              <option value="21">Sports</option>
              <option value="22">Geography</option>
              <option value="23">History</option>
            </select>
          </div>
          <div className="input-group">
            <label>Time Limit per Question (seconds)</label>
            <input 
              type="number" 
              className="input-field" 
              value={timeLimit} 
              onChange={e => setTimeLimit(Number(e.target.value))}
              min={5} max={60}
            />
          </div>
          <button className="btn btn-primary" onClick={createRoom} disabled={status === 'loading'}>
            {status === 'loading' ? 'Creating...' : 'Create Room'}
          </button>
        </div>
      </div>
    );
  }

  if (status === 'waiting') {
    return (
      <div className="container animate-fade-in" style={{ textAlign: 'center' }}>
        <h1>Room Code: {roomCode}</h1>
        <div className="glass-panel" style={{ marginTop: '2rem' }}>
          <h3><Users size={24} style={{verticalAlign: 'middle', marginRight: '0.5rem'}}/> Waiting for Players ({players.length})</h3>
          <ul style={{ listStyle: 'none', marginTop: '1rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            {players.map((p, i) => (
              <li key={i} style={{ padding: '0.5rem 1rem', background: 'rgba(255,255,255,0.1)', borderRadius: '2rem' }}>{p.name}</li>
            ))}
          </ul>
          {players.length > 0 && (
            <button className="btn btn-primary" onClick={startQuiz} style={{ marginTop: '2rem' }}>
              <Play size={20} /> Start Quiz
            </button>
          )}
        </div>
      </div>
    );
  }

  if (status === 'playing') {
    return (
      <div className="container animate-fade-in">
        <div className="glass-panel">
          <h2>Question {currentQuestion?.index + 1} of {currentQuestion?.total}</h2>
          <h3 style={{ margin: '2rem 0' }}>{currentQuestion?.question}</h3>
          
          <div className="options-grid" style={{ pointerEvents: 'none' }}>
            {currentQuestion?.options.map((opt, i) => {
              let className = "option-btn";
              if (currentQuestion.correctAnswer) {
                if (opt === currentQuestion.correctAnswer) className += " correct";
                else className += " incorrect";
              }
              return (
                <div key={i} className={className}>
                  {opt}
                </div>
              );
            })}
          </div>

          {currentQuestion?.correctAnswer && (
            <div style={{ marginTop: '2rem', textAlign: 'center' }}>
              <button className="btn btn-primary" onClick={nextQuestion}>
                Next <ChevronRight size={20} />
              </button>
              
              <div style={{ marginTop: '2rem', textAlign: 'left' }}>
                <h4>Current Leaderboard</h4>
                <ul className="leaderboard-list">
                  {leaderboard.map((p, i) => (
                    <li key={i} className="leaderboard-item">
                      <span>{i + 1}. {p.name}</span>
                      <span>{p.score} pts</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (status === 'finished') {
    return (
      <div className="container animate-fade-in" style={{ textAlign: 'center' }}>
        <div className="glass-panel">
          <Trophy size={64} color="var(--warning)" style={{ margin: '0 auto 1rem' }} />
          <h1>Final Results</h1>
          <ul className="leaderboard-list" style={{ textAlign: 'left', maxWidth: '400px', margin: '2rem auto' }}>
            {leaderboard.map((p, i) => (
              <li key={i} className="leaderboard-item">
                <span>{i + 1}. {p.name}</span>
                <span>{p.score} pts</span>
              </li>
            ))}
          </ul>
          <button className="btn btn-secondary" onClick={() => window.location.reload()}>New Game</button>
        </div>
      </div>
    );
  }

  return null;
}
