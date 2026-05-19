import React from 'react';
import { render, screen, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { GameProvider, useGameContext } from './GameContext';
import { describe, it, expect, beforeEach } from 'vitest';

// Mock localStorage
const mockLocalStorage = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => { store[key] = value.toString(); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { store = {}; }
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage
});

// A component to consume the context and expose testing triggers
const TestComponent = () => {
  const { state, globalState, addGameSession } = useGameContext();

  return (
    <div>
      <div data-testid="games-played">{state.stats.gamesPlayed}</div>
      <div data-testid="total-score">{state.stats.totalScore}</div>
      <div data-testid="memory-skill">{state.skills.memory}</div>
      <div data-testid="speed-skill">{state.skills.speed}</div>
      <div data-testid="game-history-length">{state.gameHistory.length}</div>
      <div data-testid="achievements-length">{state.achievements?.length || 0}</div>
      <div data-testid="memory-matrix-leaderboard-length">
        {globalState.leaderboards['memory-matrix']?.length || 0}
      </div>
      <button
        data-testid="add-session-btn"
        onClick={() => addGameSession('memory-matrix', 1200, ['memory', 'speed'])}
      >
        Add Session
      </button>
      <button
        data-testid="add-many-sessions-btn"
        onClick={() => {
            // Fill history up to 55 to test slice
            for(let i=0; i < 55; i++) {
                addGameSession('memory-matrix', 10, ['memory']);
            }
        }}
      >
        Add Many Sessions
      </button>
      <button
        data-testid="add-many-leaderboard-btn"
        onClick={() => {
            // Fill leaderboard up to 10 to test slice and sort
            addGameSession('memory-matrix', 10, []);
            addGameSession('memory-matrix', 50, []);
            addGameSession('memory-matrix', 20, []);
            addGameSession('memory-matrix', 40, []);
            addGameSession('memory-matrix', 30, []);
            addGameSession('memory-matrix', 60, []); // Should push out 10
        }}
      >
        Add Many Leaderboard
      </button>
      <button
        data-testid="add-max-skills-btn"
        onClick={() => {
             // 40 increments of +2 = +80, should cap at 100 since initial is 20
             for(let i=0; i<45; i++) {
                 addGameSession('memory-matrix', 10, ['memory']);
             }
        }}
      >
         Max Out Skills
      </button>

      {/* Output Leaderboard Scores to check sorting */}
      <div data-testid="leaderboard-scores">
        {globalState.leaderboards['memory-matrix']?.map((entry, i) => (
            <span key={i} data-testid={`lb-score-${i}`}>{entry.score}</span>
        ))}
      </div>

      {/* Output Game History to check order */}
       <div data-testid="history-first-score">
        {state.gameHistory[0]?.score}
      </div>

    </div>
  );
};

describe('GameContext - addGameSession', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('updates stats correctly', () => {
    render(
      <GameProvider>
        <TestComponent />
      </GameProvider>
    );

    expect(screen.getByTestId('games-played')).toHaveTextContent('0');
    expect(screen.getByTestId('total-score')).toHaveTextContent('0');

    act(() => {
      screen.getByTestId('add-session-btn').click();
    });

    expect(screen.getByTestId('games-played')).toHaveTextContent('1');
    expect(screen.getByTestId('total-score')).toHaveTextContent('1200');
  });

  it('updates skills correctly and caps at 100', () => {
    render(
      <GameProvider>
        <TestComponent />
      </GameProvider>
    );

    // Initial values are 20
    expect(screen.getByTestId('memory-skill')).toHaveTextContent('20');
    expect(screen.getByTestId('speed-skill')).toHaveTextContent('20');

    act(() => {
      screen.getByTestId('add-session-btn').click();
    });

    expect(screen.getByTestId('memory-skill')).toHaveTextContent('22');
    expect(screen.getByTestId('speed-skill')).toHaveTextContent('22');

    act(() => {
        screen.getByTestId('add-max-skills-btn').click();
    });

    // Should not exceed 100
    expect(screen.getByTestId('memory-skill')).toHaveTextContent('100');
  });

  it('appends to gameHistory, newest first, max 50 items', () => {
    render(
      <GameProvider>
        <TestComponent />
      </GameProvider>
    );

    expect(screen.getByTestId('game-history-length')).toHaveTextContent('0');

    act(() => {
      screen.getByTestId('add-session-btn').click();
    });

    expect(screen.getByTestId('game-history-length')).toHaveTextContent('1');
    expect(screen.getByTestId('history-first-score')).toHaveTextContent('1200');

    act(() => {
        screen.getByTestId('add-many-sessions-btn').click();
    });

    // Should cap at 50
    expect(screen.getByTestId('game-history-length')).toHaveTextContent('50');
    // The most recent session added in the loop had a score of 10
    expect(screen.getByTestId('history-first-score')).toHaveTextContent('10');
  });

  it('unlocks achievements', () => {
    render(
      <GameProvider>
        <TestComponent />
      </GameProvider>
    );

    expect(screen.getByTestId('achievements-length')).toHaveTextContent('0');

    act(() => {
      // Memory matrix with score 1200 should unlock:
      // - first_steps (games >= 1)
      // - high_scorer (score >= 1000)
      // - memory_master (score > 1000 in memory-matrix)
      screen.getByTestId('add-session-btn').click();
    });

    expect(screen.getByTestId('achievements-length')).toHaveTextContent('3');
  });

  it('updates leaderboard, sorts descending, keeps top 5', () => {
    render(
      <GameProvider>
        <TestComponent />
      </GameProvider>
    );

    expect(screen.getByTestId('memory-matrix-leaderboard-length')).toHaveTextContent('0');

    act(() => {
      screen.getByTestId('add-many-leaderboard-btn').click();
    });

    // We added 6 entries: 10, 50, 20, 40, 30, 60
    // Sorted top 5 should be: 60, 50, 40, 30, 20
    expect(screen.getByTestId('memory-matrix-leaderboard-length')).toHaveTextContent('5');

    expect(screen.getByTestId('lb-score-0')).toHaveTextContent('60');
    expect(screen.getByTestId('lb-score-1')).toHaveTextContent('50');
    expect(screen.getByTestId('lb-score-2')).toHaveTextContent('40');
    expect(screen.getByTestId('lb-score-3')).toHaveTextContent('30');
    expect(screen.getByTestId('lb-score-4')).toHaveTextContent('20');
  });
});
