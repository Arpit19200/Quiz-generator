import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import socket from '../socket';
import { Play } from 'lucide-react';

export default function JoinRoom() {
  const [roomCode, setRoomCode] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleJoin = (e) => {
    e.preventDefault();
    if (!roomCode || !name) return;
    
    setLoading(true);
    socket.emit('join_room', { roomCode, name }, (res) => {
      setLoading(false);
      if (res.success) {
        navigate(`/quiz/${roomCode}`, { state: { name } });
      } else {
        setError(res.error);
      }
    });
  };

  return (
    <div className="container animate-fade-in">
      <div className="glass-panel" style={{ maxWidth: '400px', margin: '0 auto' }}>
        <h2 style={{ textAlign: 'center' }}>Join a Game</h2>
        {error && <p style={{color: 'var(--danger)', textAlign: 'center'}}>{error}</p>}
        <form onSubmit={handleJoin}>
          <div className="input-group">
            <label>Room Code</label>
            <input 
              type="text" 
              className="input-field" 
              value={roomCode} 
              onChange={e => setRoomCode(e.target.value)}
              placeholder="e.g. 123456"
            />
          </div>
          <div className="input-group">
            <label>Your Name</label>
            <input 
              type="text" 
              className="input-field" 
              value={name} 
              onChange={e => setName(e.target.value)}
              placeholder="Nickname"
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Joining...' : <><Play size={20} /> Join</>}
          </button>
        </form>
      </div>
    </div>
  );
}
