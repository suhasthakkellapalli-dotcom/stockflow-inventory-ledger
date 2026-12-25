@echo off
cd /d "%~dp0"
echo StockFlow - Open http://127.0.0.1:4313 in your browser once the server starts.
echo Keep this window open while using the app. Press Ctrl+C to stop.
java -cp ".;h2.jar" StockFlow
if errorlevel 1 pause
