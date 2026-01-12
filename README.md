# Project 6: Stock Scanner 📈

**Author:** Dino Angelovski  
**Date:** January 10, 2026

## Overview

This project is a technical analysis stock scanner built with Node.js. It automatically fetches the complete list of symbols from NASDAQ, retrieves historical market data from Yahoo Finance, and filters stocks based on specific trend criteria.

## Features

- **Automated Symbol Discovery**: Fetches the latest ~7,000+ active tickers directly from NASDAQ.
- **Market Health Check**: Verifies the S&P 500 (VOO) trend before scanning.
- **Technical Filters**:
    - **SMA 200 Uptrend**: Ensures long-term positive trend (Positive Slope).
    - **Trend Alignment**: Checks if SMA 20, 50, and 200 are all sloping upwards.
    - **Golden Cross / Momentum**: Identifies stocks where SMA 20 > SMA 50 or recently crossed over.
- **Fundamental Data**: Retrieves Market Cap and PE Ratio for qualifying stocks.
- **Rate-Limit Safe**: Uses batching to respect API limits.

## Prerequisites

- **Node.js** (v14 or higher)

## Installation

1. Navigate to the project directory:
   ```bash
   cd stock_scanner_js
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

## Usage

Run the scanner with:

```bash
node index.js
```

The script will:
1. Check the VOO market trend.
2. Download the symbol list.
3. Scan stocks in batches (progress shown in console).
4. Save the results to `stock_report.csv`.

## Configuration

You can adjust the scan settings in `index.js`:

```javascript
// index.js
const BATCH_SIZE = 5;         // Number of concurrent requests (Keep low to avoid bans)
const MAX_STOCKS_TO_TEST = 3000; // Set to 0 to scan ALL available stocks
```

## Output

The findings are exported to **`stock_report.csv`**, including:
- **Symbol** & **Price**
- **Trend Slopes** (SMA 20, 50, 200)
- **Fundamentals** (Market Cap, PE Ratio)
- **Flags** (Is_Uptrend, Golden_Cross_Recent)

---