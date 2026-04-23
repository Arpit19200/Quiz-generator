import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Home from './components/Home';
import HostDashboard from './components/HostDashboard';
import JoinRoom from './components/JoinRoom';
import QuizView from './components/QuizView';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/host" element={<HostDashboard />} />
      <Route path="/join" element={<JoinRoom />} />
      <Route path="/quiz/:roomCode" element={<QuizView />} />
    </Routes>
  );
}

export default App;
