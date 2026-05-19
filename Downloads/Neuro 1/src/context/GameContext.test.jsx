import { describe, it, expect } from 'vitest';
import { checkAchievements } from './GameContext';

describe('checkAchievements', () => {
    const createMockProfile = (gamesPlayed = 0, achievements = []) => ({
        stats: { gamesPlayed },
        achievements,
    });

    it('returns empty array when no new achievements are met', () => {
        const profile = createMockProfile(1, ['first_steps']);
        const newAchievements = checkAchievements(profile, 'some-game', 100);
        expect(newAchievements).toEqual([]);
    });

    it('unlocks progression-based achievements correctly', () => {
        // First steps
        let profile = createMockProfile(0, []);
        expect(checkAchievements(profile, 'any-game', 0)).toContain('first_steps');

        // Dedicated
        profile = createMockProfile(9, []);
        expect(checkAchievements(profile, 'any-game', 0)).toContain('dedicated');

        // Addicted
        profile = createMockProfile(49, []);
        expect(checkAchievements(profile, 'any-game', 0)).toContain('addicted');
    });

    it('unlocks high_scorer achievement on score >= 1000', () => {
        const profile = createMockProfile(1, []);
        const newAchievements = checkAchievements(profile, 'any-game', 1000);
        expect(newAchievements).toContain('high_scorer');
    });

    it('unlocks game-specific achievements', () => {
        const profile = createMockProfile(1, []);

        expect(checkAchievements(profile, 'memory-matrix', 1001)).toContain('memory_master');
        expect(checkAchievements(profile, 'speed-match', 501)).toContain('speed_demon');
        expect(checkAchievements(profile, 'quantum-math', 501)).toContain('math_whiz');
        expect(checkAchievements(profile, 'eagle-eye', 1001)).toContain('eagle_eye');
        expect(checkAchievements(profile, 'pattern-path', 501)).toContain('pattern_pro');
        expect(checkAchievements(profile, 'word-scramble', 501)).toContain('word_wizard');
    });

    it('does not return duplicate achievements if already unlocked', () => {
        // Profile already has 'first_steps'
        const profile = createMockProfile(0, ['first_steps']);
        const newAchievements = checkAchievements(profile, 'any-game', 0);

        // Even though they played a game, 'first_steps' shouldn't be in the new achievements
        expect(newAchievements).not.toContain('first_steps');
        expect(newAchievements).toEqual([]);
    });

    it('can unlock multiple achievements in a single session', () => {
        // Player plays 10th game (unlocks 'dedicated')
        // And scores 1200 in memory-matrix (unlocks 'high_scorer' and 'memory_master')
        const profile = createMockProfile(9, ['first_steps']);
        const newAchievements = checkAchievements(profile, 'memory-matrix', 1200);

        expect(newAchievements).toHaveLength(3);
        expect(newAchievements).toContain('dedicated');
        expect(newAchievements).toContain('high_scorer');
        expect(newAchievements).toContain('memory_master');
    });
});
