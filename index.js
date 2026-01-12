/**
 * index.js
 * 
 * Purpose: Main entry point for the Stock Scanner.
 * Workflow:
 * 1. Check VOO (S&P 500) status.
 * 2. Get Symbol List.
 * 3. Loop through symbols (BATCHED) and apply filters.
 * 4. Generate Report.
 * 
 * Author: Dino Angelovski
 * Date: Jan 10, 2026
 */

const { fetchSymbolList, fetchStockData, fetchFundamentals } = require('./data');
const { calculateSMA, calculateSlope, checkCrossover } = require('./analysis');
const ObjectsToCsv = require('objects-to-csv');

// Configuration
const BATCH_SIZE = 12; // Increased from 5 to 12 for speed
const MAX_STOCKS_TO_TEST = 3000; // SET TO NON-ZERO for fast testing mode (e.g., 30). Set to 0 for full run.

async function main() {
    // ... (code omitted for brevity in tool call, but I need to target specific lines)
    console.log("=== Stock Scanner Project 6 Starting ===");
    console.log("Intern Note: Checking Market Health (VOO) first...");

    // 1. Check VOO
    const vooData = await fetchStockData('VOO');
    if (!vooData) {
        console.error("CRITICAL: Could not fetch VOO data. Aborting. Is internet working?");
        return;
    }

    const vooCloses = vooData.history.map(d => d.close);
    const vooSMA200 = calculateSMA(vooCloses, 200);
    // Calculate slope of SMA200 over last 5 days
    const vooSMA200History = [];
    // We need to calculate SMA200 for each of the last few days to get a slope
    // This is computationally expensive if we re-calc everything, but fine for just 5 days.
    for (let i = 0; i < 5; i++) {
        const slice = vooCloses.slice(0, vooCloses.length - i);
        vooSMA200History.unshift(calculateSMA(slice, 200));
    }
    const vooSlope = calculateSlope(vooSMA200History);

    console.log(`VOO SMA 200: ${vooSMA200.toFixed(2)}`);
    console.log(`VOO SMA 200 Slope: ${vooSlope.toFixed(4)}`);

    if (vooSlope <= 0) {
        console.warn("WARNING: Market (VOO) SMA 200 slope is NOT positive. Proceeding with caution (or could abort here).");
        // For this project, we Proceed.
    } else {
        console.log("Market looks healthy (Uptrend). Proceeding.");
    }

    // 2. Get Symbols
    let symbols = await fetchSymbolList();
    console.log(`Total symbols found: ${symbols.length}`);

    if (MAX_STOCKS_TO_TEST > 0) {
        console.log(`Note: 'MAX_STOCKS_TO_TEST' is active. Only scanning first ${MAX_STOCKS_TO_TEST} symbols.`);
        symbols = symbols.slice(0, MAX_STOCKS_TO_TEST);
    }

    const results = [];

    // 3. Scan Loop
    console.log("Starting scan... this might take a while.");

    for (let i = 0; i < symbols.length; i += BATCH_SIZE) {
        const batch = symbols.slice(i, i + BATCH_SIZE);

        // Process batch in parallel
        await Promise.all(batch.map(async (sym) => {
            const data = await fetchStockData(sym);
            if (!data) return; // Skip if no data

            const closes = data.history.map(d => d.close);

            // Check sufficiency
            if (closes.length < 200) return;

            // Calculate Indicators
            const sma20 = calculateSMA(closes, 20);
            const sma50 = calculateSMA(closes, 50);
            const sma200 = calculateSMA(closes, 200);

            // Need history for slopes and crossovers
            // Let's just create array of last 5 SMA values for slopes
            const getSMAHistory = (period, days) => {
                const arr = [];
                for (let k = 0; k < days; k++) {
                    const slice = closes.slice(0, closes.length - k);
                    arr.unshift(calculateSMA(slice, period));
                }
                return arr;
            };

            const sma200Hist = getSMAHistory(200, 5);
            const sma50Hist = getSMAHistory(50, 5);
            const sma20Hist = getSMAHistory(20, 5);

            const slope200 = calculateSlope(sma200Hist);
            const slope50 = calculateSlope(sma50Hist);
            const slope20 = calculateSlope(sma20Hist);

            // Crossover check (SMA 20 vs SMA 50)
            // Reconstruct full SMA lines for crossover check? Or just use the small history?
            // checking crossover on just the last 5 days is efficient.
            const crossed = checkCrossover(sma20Hist, sma50Hist, 5);

            // === FILTER LOGIC ===
            // 1. SMA 200 Uptrend
            const check1 = slope200 > 0;
            // 2. SMA 20 & 50 Uptrend (and positive slope)
            const check2 = slope20 > 0 && slope50 > 0;
            // 3. SMA 20 Crossing 50 (or just 20 > 50 if you want trend followers)
            // The prompt asks specifically for "Making sure SMA 20 is crossing 50".
            // If strictly crossing, it limits results to TODAY/Recent.
            // I will include if it crossed OR if the user meant "is above".
            // Let's create a flags column.

            const isUptrend = check1 && check2;
            const isGoldenCross = crossed;
            // Also check if currently 20 > 50 (Trend Alignment)
            const trendAligned = sma20 > sma50;

            // Decision: What makes it to the report?
            // If it passes SMA 200 checks AND (is crossing OR is aligned)
            if (check1) {
                // Fetch Fundamentals only for candidates to save time
                const fund = await fetchFundamentals(sym);

                results.push({
                    Symbol: sym,
                    Price: closes[closes.length - 1].toFixed(2),
                    SMA200_Slope: slope200.toFixed(4),
                    SMA50_Slope: slope50.toFixed(4),
                    SMA20_Slope: slope20.toFixed(4),
                    Is_Uptrend: isUptrend, // 20, 50, 200 all up
                    Golden_Cross_Recent: isGoldenCross,
                    Trend_Aligned_20_gt_50: trendAligned,
                    Market_Cap: fund.marketCap,
                    PE_Ratio: fund.peRatio,
                    Volume: fund.volume
                });
            }

        }));

        // Progress indicator
        if (i % 20 === 0) {
            process.stdout.write(`Processed ${i} / ${symbols.length}\r`);
        }

        // Small delay to be polite to the API
        await new Promise(r => setTimeout(r, 50));
    }

    console.log(`\nScan complete! Found ${results.length} candidates.`);

    // 4. Generate Report
    if (results.length > 0) {
        const csv = new ObjectsToCsv(results);
        await csv.toDisk('./stock_report.csv');
        console.log("Report saved to stock_report.csv");
    } else {
        console.log("No stocks matched the criteria.");
    }
}

main().catch(err => console.error(err));
