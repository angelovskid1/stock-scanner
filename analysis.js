/**
 * analysis.js
 * 
 * Purpose: Contains the logic for calculating technical indicators.
 * Keeping it simple with manual calculations since we just need SMA and Slope.
 * 
 * Author: Dino Angelovski
 * Date: Jan 10, 2026
 */

/**
 * Calculates the Simple Moving Average (SMA) of a given array of numbers.
 * 
 * @param {number[]} data - Array of price data (numbers).
 * @param {number} period - The number of periods for the SMA (e.g., 20, 50, 200).
 * @returns {number|null} The SMA value, or null if not enough data.
 */
function calculateSMA(data, period) {
    // Intern Note: Can't calculate SMA if we don't have enough data points!
    if (!data || data.length < period) {
        return null;
    }

    // We only care about the most recent SMA, so we take the last 'period' elements.
    const slice = data.slice(-period);
    const sum = slice.reduce((acc, val) => acc + val, 0);
    return sum / period;
}

/**
 * Calculates the Linear Regression Slope of an array.
 * This is useful to determine if the trend is definitely "up" or "down".
 * 
 * @param {number[]} data - Array of values (usually SMAs) to calculate the slope of.
 * @returns {number|null} The slope value. Positive = Up, Negative = Down.
 */
function calculateSlope(data) {
    if (!data || data.length < 2) return null;

    // We used the standard linear regression formula here:
    // Slope (m) = (N * Σ(xy) - Σx * Σy) / (N * Σ(x^2) - (Σx)^2)
    // where x is the time index (0, 1, 2...) and y is the value.

    const n = data.length;
    let sumX = 0;
    let sumY = 0;
    let sumXY = 0;
    let sumXX = 0;

    for (let i = 0; i < n; i++) {
        const x = i;
        const y = data[i];

        sumX += x;
        sumY += y;
        sumXY += (x * y);
        sumXX += (x * x);
    }

    const numerator = (n * sumXY) - (sumX * sumY);
    const denominator = (n * sumXX) - (sumX * sumX);

    if (denominator === 0) return 0; // Flat line

    return numerator / denominator;
}

/**
 * Checks if a crossover happened recently.
 * Specifically checks if LineA crossed ABOVE LineB.
 * 
 * @param {number[]} lineA - The faster moving average (e.g., SMA 20)
 * @param {number[]} lineB - The slower moving average (e.g., SMA 50)
 * @param {number} lookback - How many days back to check for the cross (default 5).
 * @returns {boolean} True if crossed above within the lookback period.
 */
function checkCrossover(lineA, lineB, lookback = 5) {
    // Need at least 'lookback + 1' points to check history
    if (!lineA || !lineB || lineA.length < lookback + 1 || lineB.length < lookback + 1) return false;

    // Check the last 'lookback' days
    for (let i = 1; i <= lookback; i++) {
        const idxCurrent = lineA.length - i;
        const idxPrev = lineA.length - i - 1;

        // Ensure we don't go out of bounds
        if (idxPrev < 0) continue;

        const currA = lineA[idxCurrent];
        const currB = lineB[idxCurrent];

        const prevA = lineA[idxPrev];
        const prevB = lineB[idxPrev];

        // Golden Cross logic: Prev A < Prev B  AND  Curr A > Curr B
        if (prevA < prevB && currA > currB) {
            return true;
        }
    }
    return false;
}

module.exports = {
    calculateSMA,
    calculateSlope,
    checkCrossover
};
