@echo off
setlocal
cd /d "D:\Antigravity\scratch\anatofit"

:: Check if AnatoFit Mobile/Desktop Server is already listening on port 4782
netstat -ano | findstr ":4782 " | findstr "LISTENING" >nul 2>&1
if errorlevel 1 (
    powershell -NoProfile -WindowStyle Hidden -Command "Start-Process -FilePath 'node' -ArgumentList 'D:\Antigravity\scratch\anatofit\web-preview\server.mjs' -WorkingDirectory 'D:\Antigravity\scratch\anatofit' -WindowStyle Hidden"
    timeout /t 1 /nobreak >nul
)

:: Open in Chrome App Mode (Mobile Portrait Viewport Ready + Shows Wi-Fi Mobile Phone URL)
if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
    start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" --app=http://localhost:4782 --window-size=440,880
) else (
    start "" "http://localhost:4782"
)
exit /b 0
