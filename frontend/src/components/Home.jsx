import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Users } from 'lucide-react';

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="container animate-fade-in">
      <div className="glass-panel" style={{ textAlign: 'center' }}>
        <h1>Real-time Quiz App</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>Compete with your friends in real-time!</p>
        
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
          <button className="btn btn-primary" onClick={() => navigate('/join')}>
            <Play size={20} /> Join a Game
          </button>
          <button className="btn btn-secondary" onClick={() => navigate('/host')}>
            <Users size={20} /> Host a Game
          </button>
        </div>
      </div>
    </div>
  );
}
