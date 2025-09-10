import React from 'react';
import { Toaster } from 'sonner';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import LandingPage from './components/LandingPage';
import ConferenceRoom from './components/ConferenceRoom';
import { ThemeProvider } from './contexts/ThemeContext';
import './App.css';

function App() {
  return (
    <ThemeProvider>
      <Router>
        <div className="App">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/room/:roomId" element={<ConferenceRoom />} />
          </Routes>
          <Toaster 
            position="bottom-right"
            theme="system"
            richColors
            closeButton
            duration={4000}
          />
        </div>
      </Router>
    </ThemeProvider>
  );
}

export default App;