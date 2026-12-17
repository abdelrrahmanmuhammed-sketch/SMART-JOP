@echo off
chcp 65001 >nul
title Smart Job Platform Server
echo ============================================
echo   منصة التوظيف الذكية - تشغيل السيرفر
echo ============================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [خطأ] برنامج Node.js غير مثبت على الجهاز.
    echo يرجى تحميله وتثبيته من https://nodejs.org
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo [1/2] جاري تثبيت مكتبات السيرفر لأول مرة...
    call npm install
    if %errorlevel% neq 0 (
        echo [خطأ] فشل تثبيت المكتبات.
        pause
        exit /b 1
    )
)

echo [2/2] جاري تشغيل السيرفر على http://localhost:3000 ...
start "" "http://localhost:3000"
node server.js
pause
