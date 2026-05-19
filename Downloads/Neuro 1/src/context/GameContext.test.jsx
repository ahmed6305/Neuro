import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { GameProvider, useGameContext } from './GameContext';

// Mock localStorage
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => {
      store[key] = value.toString();
    },
    clear: () => {
      store = {};
    },
    removeItem: (key) => {
      delete store[key];
    }
  };
})();
Object.defineProperty(window, 'localStorage', { value: localStorageMock });

// Mock window.confirm
window.confirm = vi.fn();

// Dummy component to consume context
const TestComponent = () => {
  const context = useGameContext();

  if (!context) {
    return <div>No context</div>;
  }

  return (
    <div>
      <div data-testid="profile-name">{context.state?.name}</div>
      <div data-testid="active-profile-id">{context.globalState?.activeProfileId}</div>
      <div data-testid="total-score">{context.state?.stats?.totalScore}</div>
      <div data-testid="games-played">{context.state?.stats?.gamesPlayed}</div>
      <div data-testid="memory-skill">{context.state?.skills?.memory}</div>
      <div data-testid="sound-enabled">{context.state?.settings?.soundEnabled ? 'true' : 'false'}</div>

      <button
        onClick={() => context.addGameSession('memory-matrix', 1500, ['memory'])}
        data-testid="btn-add-session-high"
      >
        Add Session High
      </button>

      <button
        onClick={() => context.createProfile('Test User 2')}
        data-testid="btn-create-profile"
      >
        Create Profile
      </button>

      <button
        onClick={() => context.updateSettings({ soundEnabled: false })}
        data-testid="btn-update-settings"
      >
        Update Settings
      </button>

      <button
        onClick={() => context.resetProgress()}
        data-testid="btn-reset-progress"
      >
        Reset Progress
      </button>
    </div>
  );
};

describe('GameContext', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
  });

  it('provides default state with a new profile on first load', () => {
    render(
      <GameProvider>
        <TestComponent />
      </GameProvider>
    );

    expect(screen.getByTestId('profile-name')).toHaveTextContent('Neuro Explorer');
    expect(screen.getByTestId('total-score')).toHaveTextContent('0');
    expect(screen.getByTestId('games-played')).toHaveTextContent('0');

    const savedState = JSON.parse(window.localStorage.getItem('neuro1_state_v2'));
    expect(savedState).toBeDefined();
    expect(savedState.activeProfileId).toBeDefined();
    expect(Object.keys(savedState.profiles).length).toBe(1);
  });

  it('loads existing state from localStorage if available', () => {
    const mockState = {
      activeProfileId: 'profile123',
      profiles: {
        'profile123': {
          id: 'profile123',
          name: 'Saved User',
          joinDate: new Date().toISOString(),
          stats: { totalScore: 500, gamesPlayed: 5, currentStreak: 1, lastLoginDate: new Date().toISOString() },
          skills: { memory: 25, speed: 20, attention: 20, math: 20, visual: 20 },
          gameHistory: [],
          achievements: [],
          settings: { soundEnabled: true }
        }
      },
      leaderboards: {}
    };
    window.localStorage.setItem('neuro1_state_v2', JSON.stringify(mockState));

    render(
      <GameProvider>
        <TestComponent />
      </GameProvider>
    );

    expect(screen.getByTestId('profile-name')).toHaveTextContent('Saved User');
    expect(screen.getByTestId('total-score')).toHaveTextContent('500');
    expect(screen.getByTestId('games-played')).toHaveTextContent('5');
    expect(screen.getByTestId('active-profile-id')).toHaveTextContent('profile123');
  });

  it('updates state correctly when a game session is added', () => {
    render(
      <GameProvider>
        <TestComponent />
      </GameProvider>
    );

    // Initial state
    expect(screen.getByTestId('total-score')).toHaveTextContent('0');
    expect(screen.getByTestId('games-played')).toHaveTextContent('0');
    expect(screen.getByTestId('memory-skill')).toHaveTextContent('20');

    // Add session
    act(() => {
      screen.getByTestId('btn-add-session-high').click();
    });

    // Updated state
    expect(screen.getByTestId('total-score')).toHaveTextContent('1500');
    expect(screen.getByTestId('games-played')).toHaveTextContent('1');
    expect(screen.getByTestId('memory-skill')).toHaveTextContent('22');

    // Check if achievements are unlocked (first_steps, high_scorer, memory_master)
    const savedState = JSON.parse(window.localStorage.getItem('neuro1_state_v2'));
    const profileId = savedState.activeProfileId;
    const achievements = savedState.profiles[profileId].achievements;

    expect(achievements).toContain('first_steps');
    expect(achievements).toContain('high_scorer');
    expect(achievements).toContain('memory_master');
  });

  it('creates and switches to a new profile', () => {
    render(
      <GameProvider>
        <TestComponent />
      </GameProvider>
    );

    expect(screen.getByTestId('profile-name')).toHaveTextContent('Neuro Explorer');
    const firstProfileId = screen.getByTestId('active-profile-id').textContent;

    act(() => {
      screen.getByTestId('btn-create-profile').click();
    });

    expect(screen.getByTestId('profile-name')).toHaveTextContent('Test User 2');
    const secondProfileId = screen.getByTestId('active-profile-id').textContent;

    expect(secondProfileId).not.toBe(firstProfileId);

    const savedState = JSON.parse(window.localStorage.getItem('neuro1_state_v2'));
    expect(Object.keys(savedState.profiles).length).toBe(2);
  });

  it('updates settings', () => {
    render(
      <GameProvider>
        <TestComponent />
      </GameProvider>
    );

    expect(screen.getByTestId('sound-enabled')).toHaveTextContent('true');

    act(() => {
      screen.getByTestId('btn-update-settings').click();
    });

    expect(screen.getByTestId('sound-enabled')).toHaveTextContent('false');
  });

  it('resets progress when confirmed', () => {
    window.confirm.mockReturnValue(true); // User confirms reset

    render(
      <GameProvider>
        <TestComponent />
      </GameProvider>
    );

    // Add some progress first
    act(() => {
      screen.getByTestId('btn-add-session-high').click();
    });

    expect(screen.getByTestId('total-score')).toHaveTextContent('1500');

    // Reset progress
    act(() => {
      screen.getByTestId('btn-reset-progress').click();
    });

    // Score should be back to 0
    expect(screen.getByTestId('total-score')).toHaveTextContent('0');
    expect(window.confirm).toHaveBeenCalledWith("Are you sure you want to reset all progress for this profile? This cannot be undone.");
  });

  it('does not reset progress when cancelled', () => {
    window.confirm.mockReturnValue(false); // User cancels reset

    render(
      <GameProvider>
        <TestComponent />
      </GameProvider>
    );

    // Add some progress first
    act(() => {
      screen.getByTestId('btn-add-session-high').click();
    });

    expect(screen.getByTestId('total-score')).toHaveTextContent('1500');

    // Attempt to reset progress
    act(() => {
      screen.getByTestId('btn-reset-progress').click();
    });

    // Score should still be 1500
    expect(screen.getByTestId('total-score')).toHaveTextContent('1500');
  });
});
