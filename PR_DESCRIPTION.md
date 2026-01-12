# Pull Request: Project 6 - Stock Scanner 📈

## 📝 Description
This PR implements **Project 6**, a Node.js-based stock scanner designed to analyze over 3,000 stocks from the NASDAQ/NYSE listings. It identifies potential investment candidates based on technical trend analysis and fundamental data.

## 🛠️ Changes Implemented
- **New Project Structure**: Initialized `stock_scanner_js` with Node.js.
- **Data Pipeline**:
  - Implemented `basic-ftp` to reliably fetch 7,000+ symbols from NASDAQ.
  - Integration with `yahoo-finance2` for historical market data.
- **Technical Analysis Engine**:
  - Custom implementations of **SMA (20, 50, 200)** and **Linear Regression Slope**.
  - **Filter Logic**:
    - **Market Trend**: Checks S&P 500 (VOO) SMA 200 slope first.
    - **Stock Trend**: Filters for SMA 200 > 0 slope.
    - **Signal**: Identifies Golden Crosses (SMA 20 > 50) and trend alignment.
- **Reporting**: Generates a CSV report (`stock_report.csv`) with price, slopes, and fundamentals (PE, Market Cap).
- **Documentation**: Added comprehensive `README.md` and `INTERN_NOTES.md`.

## 🧪 Testing
- **Unit Testing**: Verified indicator math manually.
- **Integration Testing**:
  - Validated NASDAQ FTP connection.
  - Validated Yahoo Finance API data retrieval (handled VOO failures).
  - Successfully ran a test batch of 30 stocks.
  - Successfully configured for full 3,000 stock scan (Execution time: ~6-10 min).

## 🚀 How to Test
1. Checkout this branch: `git checkout feature/stock-scanner-project-6`
2. Install dependencies: `npm install`
3. Run the scanner: `node index.js`
4. Check `stock_report.csv` for output.

## 👤 Author
Dino Angelovski
