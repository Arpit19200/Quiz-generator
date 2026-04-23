import React, { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import socket from '../socket';
import { Trophy } from 'lucide-react';

export default function QuizView() {
  const { roomCode } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const name = location.state?.name;

  const [status, setStatus] = useState('waiting'); // waiting, playing, question_ended, finished
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [leaderboard, setLeaderboard] = useState([]);

  useEffect(() => {
    if (!name) {
      navigate('/join');
      return;
    }

    socket.on('question_started', (data) => {
      setStatus('playing');
      setCurrentQuestion(data);
      setSelectedAnswer(null);
      setTimeLeft(data.timeLimit);
    });

    socket.on('question_ended', (data) => {
      setStatus('question_ended');
      setCurrentQuestion(prev => ({ ...prev, correctAnswer: data.correctAnswer }));
      setLeaderboard(data.leaderboard);
    });

    socket.on('quiz_finished', (finalLeaderboard) => {
      setStatus('finished');
      setLeaderboard(finalLeaderboard);
    });

    return () => {
      socket.off('question_started');
      socket.off('question_ended');
      socket.off('quiz_finished');
    };
  }, [name, navigate]);

  useEffect(() => {
    let timer;
    if (status === 'playing' && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [status, timeLeft]);

  const submitAnswer = (answer) => {
    if (selectedAnswer || status !== 'playing') return;
    setSelectedAnswer(answer);
    socket.emit('submit_answer', { roomCode, answer });
  };

  if (status === 'waiting') {
    return (
      <div className="container animate-fade-in" style={{ textAlign: 'center' }}>
        <div className="glass-panel">
          <h2>You're in!</h2>
          <p style={{ color: 'var(--text-muted)' }}>Waiting for the host to start the quiz...</p>
          <div className="progress-container" style={{ width: '50%', margin: '2rem auto 0' }}>
            <div className="progress-bar" style={{ width: '100%', animation: 'pulse 2s infinite' }}></div>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'playing' || status === 'question_ended') {
    return (
      <div className="container animate-fade-in">
        <div className="glass-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'var(--text-muted)' }}>Question {currentQuestion?.index + 1} of {currentQuestion?.total}</span>
            <span style={{ fontWeight: 'bold', fontSize: '1.25rem', color: timeLeft <= 5 ? 'var(--danger)' : 'white' }}>
              {Math.max(0, timeLeft)}s
            </span>
          </div>
          
          <div className="progress-container">
            <div 
              className="progress-bar" 
              style={{ width: `${(timeLeft / currentQuestion?.timeLimit) * 100}%`, transition: 'width 1s linear' }}
            ></div>
          </div>

          <h3 style={{ margin: '2rem 0', textAlign: 'center' }}>{currentQuestion?.question}</h3>
          
          <div className="options-grid">
            {currentQuestion?.options.map((opt, i) => {
              let className = "option-btn";
              if (selectedAnswer === opt) className += " selected";
              
              if (status === 'question_ended') {
                if (opt === currentQuestion.correctAnswer) className += " correct";
                else if (selectedAnswer === opt) className += " incorrect";
              }

              return (
                <button 
                  key={i} 
                  className={className}
                  onClick={() => submitAnswer(opt)}
                  disabled={!!selectedAnswer || status !== 'playing'}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {status === 'question_ended' && (
            <div className="animate-fade-in" style={{ marginTop: '2rem', textAlign: 'center' }}>
              <p style={{ fontSize: '1.25rem', fontWeight: 'bold', color: selectedAnswer === currentQuestion.correctAnswer ? 'var(--success)' : 'var(--danger)' }}>
                {selectedAnswer === currentQuestion.correctAnswer ? 'Correct! +Points' : 'Incorrect!'}
              </p>
              <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>Waiting for host to continue...</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (status === 'finished') {
    const myScore = leaderboard.find(p => p.name === name)?.score || 0;
    const myRank = leaderboard.findIndex(p => p.name === name) + 1;

    return (
      <div className="container animate-fade-in" style={{ textAlign: 'center' }}>
        <div className="glass-panel">
          <Trophy size={64} color="var(--warning)" style={{ margin: '0 auto 1rem' }} />
          <h1>Quiz Finished!</h1>
          <h2>Your Score: {myScore} pts (Rank #{myRank})</h2>
          
          <ul className="leaderboard-list" style={{ textAlign: 'left', maxWidth: '400px', margin: '2rem auto' }}>
            {leaderboard.map((p, i) => (
              <li key={i} className="leaderboard-item">
                <span>{i + 1}. {p.name}</span>
                <span>{p.score} pts</span>
              </li>
            ))}
          </ul>
          <button className="btn btn-secondary" onClick={() => navigate('/')}>Back to Home</button>
        </div>
      </div>
    );
  }

  return null;
}
