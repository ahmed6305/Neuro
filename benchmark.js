const { performance } = require('perf_hooks');

const gameHistory = Array.from({ length: 100000 }, (_, i) => ({
    gameId: `game-${i % 10}`,
    score: Math.random() * 1000,
    date: Date.now() - Math.random() * 10000000000
}));

// Baseline simulation
function renderBaseline() {
    const gameCounts = gameHistory.reduce((acc, game) => {
        acc[game.gameId] = (acc[game.gameId] || 0) + 1;
        return acc;
    }, {});

    const distributionData = Object.keys(gameCounts).map(key => ({
        name: key.replace('-', ' ').toUpperCase(),
        count: gameCounts[key]
    }));
    return distributionData;
}

// Optimized simulation
let memoizedDistributionData = null;
let lastGameHistory = null;
function renderOptimized() {
    if (lastGameHistory !== gameHistory) {
        const gameCounts = gameHistory.reduce((acc, game) => {
            acc[game.gameId] = (acc[game.gameId] || 0) + 1;
            return acc;
        }, {});

        memoizedDistributionData = Object.keys(gameCounts).map(key => ({
            name: key.replace('-', ' ').toUpperCase(),
            count: gameCounts[key]
        }));
        lastGameHistory = gameHistory;
    }
    return memoizedDistributionData;
}

// Run baseline
const baselineStart = performance.now();
for (let i = 0; i < 100; i++) {
    renderBaseline();
}
const baselineEnd = performance.now();
const baselineTime = baselineEnd - baselineStart;

// Run optimized
const optStart = performance.now();
for (let i = 0; i < 100; i++) {
    renderOptimized();
}
const optEnd = performance.now();
const optTime = optEnd - optStart;

console.log(`Baseline (100 renders): ${baselineTime.toFixed(2)}ms`);
console.log(`Optimized (100 renders): ${optTime.toFixed(2)}ms`);
console.log(`Improvement: ${((baselineTime - optTime) / baselineTime * 100).toFixed(2)}% faster`);
