import { useState, useEffect, useMemo, useRef } from 'react';
import './App.css';
import { players } from './data';

function formatHeight(inches) {
  const ft = Math.floor(inches / 12);
  const inc = inches % 12;
  return `${ft}'${inc}"`;
}

function getArrow(guessVal, targetVal) {
  if (guessVal < targetVal) return '↑';
  if (guessVal > targetVal) return '↓';
  return '';
}

function App() {
  const [targetPlayer, setTargetPlayer] = useState(null);
  const [guesses, setGuesses] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [gameStatus, setGameStatus] = useState('playing'); // playing, won
  const [showDropdown, setShowDropdown] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    // Pick random player
    const randomPlayer = players[Math.floor(Math.random() * players.length)];
    setTargetPlayer(randomPlayer);
    
    // Auto-focus search on load if on desktop
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const handleGuess = (player) => {
    if (gameStatus !== 'playing') return;
    
    setGuesses([player, ...guesses]);
    setSearchQuery('');
    setShowDropdown(false);
    
    if (player.name === targetPlayer.name) {
      setGameStatus('won');
    }
  };

  const handleShare = () => {
    let shareText = `Footballer Guess\n${guesses.length} Tries\n\n`;
    
    // Guesses are stored newest first, so reverse them for the logical timeline
    const timeline = [...guesses].reverse();
    
    timeline.forEach((guess) => {
      let rowStr = '';
      
      // Name (actually Weddle usually doesn't show the name column in the share, but let's include all 7 for consistency or just 6 attributes. Let's do 7)
      rowStr += guess.name === targetPlayer.name ? '🟩' : '⬛';
      
      // Club
      rowStr += guess.club === targetPlayer.club ? '🟩' : (guess.league === targetPlayer.league ? '🟨' : '⬛');
      
      // Nat
      rowStr += guess.nationality === targetPlayer.nationality ? '🟩' : (guess.continent === targetPlayer.continent ? '🟨' : '⬛');
      
      // Pos
      rowStr += guess.position === targetPlayer.position ? '🟩' : (guess.positionGroup === targetPlayer.positionGroup ? '🟨' : '⬛');
      
      // Age
      rowStr += guess.age === targetPlayer.age ? '🟩' : (Math.abs(guess.age - targetPlayer.age) <= 2 ? '🟨' : '⬛');
      
      // Ht
      rowStr += guess.height === targetPlayer.height ? '🟩' : (Math.abs(guess.height - targetPlayer.height) <= 2 ? '🟨' : '⬛');
      
      // Jersey
      rowStr += guess.jersey === targetPlayer.jersey ? '🟩' : (Math.abs(guess.jersey - targetPlayer.jersey) <= 2 ? '🟨' : '⬛');
      
      shareText += rowStr + '\n';
    });
    
    // Depending on browser permissions, writeText might need a fallback or just use standard API
    navigator.clipboard.writeText(shareText).then(() => {
      alert("Results copied to clipboard! Share them with your friends.");
    }).catch(err => {
      console.error("Could not copy text: ", err);
      alert("Failed to copy. Your browser might not support clipboard operations.");
    });
  };

  const filteredPlayers = useMemo(() => {
    if (!searchQuery) return [];
    const lowerQuery = searchQuery.toLowerCase();
    return players.filter(p => 
      p.name.toLowerCase().includes(lowerQuery) &&
      !guesses.some(g => g.name === p.name)
    );
  }, [searchQuery, guesses]);

  if (!targetPlayer) return <div className="loading">Loading...</div>;

  return (
    <div className="app-container">
      <header>
        <h1>FOOTBALLER GUESS</h1>
        <p className="subtitle">Guess the mystery player!</p>
        <button className="how-to-btn" onClick={() => setShowRules(true)}>How to Play</button>
      </header>
      
      {showRules && (
        <div className="modal-overlay" onClick={() => setShowRules(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="close-btn" onClick={() => setShowRules(false)}>×</button>
            <h2>How to Play</h2>
            <p>Guess the mystery footballer in as few tries as possible.</p>
            <ul>
              <li><strong>Green</strong>: Exact match for that column.</li>
              <li><strong>Yellow</strong>: Partial match (e.g. same league or continent, or within ±2 for age/height/jersey).</li>
              <li><strong>Arrows (↑ / ↓)</strong>: Indicates if the target player's attribute is higher or lower than your guess.</li>
            </ul>
          </div>
        </div>
      )}

      {gameStatus === 'won' && (
        <div className="victory-banner">
          <h2>🎉 You got it in {guesses.length} {guesses.length === 1 ? 'guess' : 'guesses'}! 🎉</h2>
          <div className="victory-actions">
            <button onClick={handleShare} className="share-btn">Share Results <span role="img" aria-label="share">📤</span></button>
            <button onClick={() => window.location.reload()} className="play-again-btn">Play Again</button>
          </div>
        </div>
      )}

      {gameStatus === 'playing' && (
        <div className="search-container" ref={containerRef}>
          <input 
            type="text" 
            placeholder="Search for a player..." 
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowDropdown(true);
            }}
            onFocus={() => setShowDropdown(true)}
            className="search-input"
          />
          {showDropdown && filteredPlayers.length > 0 && (
            <ul className="dropdown">
              {filteredPlayers.map(p => (
                <li key={p.name} onClick={() => handleGuess(p)}>
                  {p.name} <span className="dropdown-club">{p.club}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="board-container">
        {guesses.length > 0 && (
          <div className="grid-header">
            <div>Name</div>
            <div>Club</div>
            <div>Nat</div>
            <div>Pos</div>
            <div>Age</div>
            <div>Ht</div>
            <div>#</div>
          </div>
        )}
        
        <div className="guesses-list">
          {guesses.map((guess, idx) => {
            // Logic for each column
            const isNameCorrect = guess.name === targetPlayer.name;
            
            const clubStatus = guess.club === targetPlayer.club ? 'correct' : (guess.league === targetPlayer.league ? 'partial' : 'incorrect');
            const natStatus = guess.nationality === targetPlayer.nationality ? 'correct' : (guess.continent === targetPlayer.continent ? 'partial' : 'incorrect');
            const posStatus = guess.position === targetPlayer.position ? 'correct' : (guess.positionGroup === targetPlayer.positionGroup ? 'partial' : 'incorrect');
            
            const ageDiff = Math.abs(guess.age - targetPlayer.age);
            const ageStatus = ageDiff === 0 ? 'correct' : (ageDiff <= 2 ? 'partial' : 'incorrect');
            const ageArrow = getArrow(guess.age, targetPlayer.age);

            const htDiff = Math.abs(guess.height - targetPlayer.height);
            const htStatus = htDiff === 0 ? 'correct' : (htDiff <= 2 ? 'partial' : 'incorrect');
            const htArrow = getArrow(guess.height, targetPlayer.height);

            const jerseyDiff = Math.abs(guess.jersey - targetPlayer.jersey);
            const jerseyStatus = jerseyDiff === 0 ? 'correct' : (jerseyDiff <= 2 ? 'partial' : 'incorrect');
            const jerseyArrow = getArrow(guess.jersey, targetPlayer.jersey);

            return (
              <div key={idx} className="guess-row">
                <div className={`tile name-tile ${isNameCorrect ? 'correct' : 'incorrect'}`}>
                  {guess.name}
                </div>
                <div className={`tile ${clubStatus}`}>
                  <div className="value">{guess.club}</div>
                </div>
                <div className={`tile ${natStatus}`}>
                  <div className="value">{guess.nationality}</div>
                </div>
                <div className={`tile ${posStatus}`}>
                  <div className="value">{guess.position}</div>
                </div>
                <div className={`tile ${ageStatus}`}>
                  <div className="value">{guess.age}</div>
                  <div className="arrow">{ageArrow}</div>
                </div>
                <div className={`tile ${htStatus}`}>
                  <div className="value">{formatHeight(guess.height)}</div>
                  <div className="arrow">{htArrow}</div>
                </div>
                <div className={`tile ${jerseyStatus}`}>
                  <div className="value">{guess.jersey}</div>
                  <div className="arrow">{jerseyArrow}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default App;
