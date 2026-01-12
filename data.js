/**
 * data.js
 * 
 * Purpose: Handles all external data fetching.
 * 1. Getting the master list of symbols from NASDAQ.
 * 2. Getting individual stock data from Yahoo Finance.
 * 
 * Author: Dino Angelovski
 * Date: Jan 10, 2026
 */

const axios = require('axios');
const ftp = require("basic-ftp")
const YFModule = require('yahoo-finance2').default;
const yahooFinance = new YFModule({ suppressNotices: ['ripHistorical'] }); // Instantiate & suppress deprecated notice
const { parse } = require('csv-parse/sync');

// FTP Details
const NASDAQ_FTP_HOST = "ftp.nasdaqtrader.com";
const NASDAQ_FTP_PATH = "/SymbolDirectory/nasdaqtraded.txt";

/**
 * Fetches the master symbol list from NASDAQ.
 * Filters out ETFs and Test issues to keep the list clean.
 * 
 * @returns {Promise<string[]>} List of symbol strings.
 */
async function fetchSymbolList() {
    console.log("Intern Log: Fetching symbol list from NASDAQ (FTP)...");
    const client = new ftp.Client()
    client.ftp.verbose = false

    try {
        await client.access({
            host: NASDAQ_FTP_HOST,
        })

        // Download to a writable stream (memory)
        const Writable = require('stream').Writable;
        let csvData = "";
        const writable = new Writable({
            write(chunk, encoding, callback) {
                csvData += chunk.toString();
                callback();
            }
        });

        await client.downloadTo(writable, NASDAQ_FTP_PATH);
        await client.close();

        // The file is pipe-delimited '|'
        // Last line is usually file creation time, need to be careful.
        // 'skip_empty_lines' handles the end.
        const records = parse(csvData, {
            delimiter: '|',
            columns: true,
            skip_empty_lines: true,
            relax_column_count: true // Handle the footer line (File Creation Time)
        });

        // Filter: 
        // 'ETF' == 'N' (Not an ETF)
        // 'Test Issue' == 'N' (Real stock)
        // 'Nasdaq Traded' == 'Y' (Actively traded)
        const stocks = records.filter(record =>
            record['ETF'] === 'N' &&
            record['Test Issue'] === 'N' &&
            record['Nasdaq Traded'] === 'Y'
        );

        console.log(`Intern Log: Found ${stocks.length} valid stock symbols.`);

        // Extract just the symbol string
        return stocks.map(s => s['Symbol']);
    } catch (error) {
        console.error("Intern Error: Failed to fetch symbol list.", error.message);
        client.close();
        return [];
    }
}

/**
 * Fetches historical data and basic fundamental info for a single symbol.
 * 
 * @param {string} symbol - The stock ticker.
 * @returns {Promise<object|null>} The data object or null if failed.
 */
async function fetchStockData(symbol) {
    // Cleanup symbol: NASDAQ file sometimes uses dots or other chars that YF handles differently?
    // Usually YF expects 'BRK-B' for 'BRK.B'.
    // The NASDAQ file has 'BRK.B' usually.
    // Let's replace '.' with '-' just in case.
    const yfSymbol = symbol.replace(/\./g, '-');

    try {
        // We need about 300 days of history to calculate SMA 200 reliably.
        // Calculate date 400 days ago to be safe
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 400); // 400 days ago
        const endDate = new Date(); // Today

        const queryOptions = {
            period1: startDate.toISOString().split('T')[0], // YYYY-MM-DD
            period2: endDate.toISOString().split('T')[0],   // YYYY-MM-DD
            interval: '1d'
        };

        // suppressConsole: true to keep output clean if symbol invalid
        const history = await yahooFinance.historical(yfSymbol, queryOptions);

        if (!history || history.length < 200) {
            // Not enough history for SMA 200
            return null;
        }

        // Ideally we also want Market Cap, PE, etc.
        // This requires a separate call 'quoteSummary'.
        // Warning: This doubles the API calls!
        // For the purpose of the scanner, maybe we only fetch this IF it passes the technicals?
        // That would save a lot of time.
        // returning just history for now.
        return {
            symbol: yfSymbol,
            history: history
        };

    } catch (e) {
        // It's common for some symbols to fail (delisted, different ticker on YF, etc.)
        // Don't crash, just return null.
        // Uncomment mainly for debugging VOO or specific symbols
        if (symbol === 'VOO') console.error(`Intern Error: Failed to fetch VOO. Details: ${e.message}`);
        return null;
    }
}

/**
 * Fetches fundamentals (Market Cap, PE) for the final report.
 * Only call this for the winners!
 */
async function fetchFundamentals(symbol) {
    try {
        const result = await yahooFinance.quoteSummary(symbol, { modules: ['summaryDetail', 'price'] });

        // Extract what we need safely
        const summary = result.summaryDetail || {};
        const price = result.price || {};

        return {
            marketCap: summary.marketCap,
            peRatio: summary.trailingPE,
            forwardPE: summary.forwardPE,
            price: price.regularMarketPrice,
            volume: summary.volume
        };
    } catch (e) {
        return {};
    }
}

module.exports = {
    fetchSymbolList,
    fetchStockData,
    fetchFundamentals
};
