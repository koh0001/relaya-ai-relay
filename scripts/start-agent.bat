@echo off
REM Relaya Agent Quick Start Script (Windows)
REM 이 스크립트를 작업 디렉토리에 복사하여 사용하세요

REM 설정 (수정하세요)
if "%RELAY_URL%"=="" set RELAY_URL=ws://localhost:4000/ws/agent
if "%AGENT_ID%"=="" set AGENT_ID=%COMPUTERNAME%-agent
if "%AGENT_TOKEN%"=="" set AGENT_TOKEN=

echo.
echo ════════════════════════════════════════════════
echo        Relaya Agent Quick Start
echo ════════════════════════════════════════════════
echo.

REM 토큰 확인
if "%AGENT_TOKEN%"=="" (
    echo [WARNING] AGENT_TOKEN이 설정되지 않았습니다.
    echo.
    echo 사용법:
    echo   set AGENT_TOKEN=your-token
    echo   start-agent.bat
    echo.
    pause
    exit /b 1
)

REM 현재 디렉토리를 workspace로 사용
set WORKSPACE=%CD%

echo Relay URL:  %RELAY_URL%
echo Agent ID:   %AGENT_ID%
echo Workspace:  %WORKSPACE%
echo.

REM Relaya 프로젝트 경로 (수정 필요)
if "%RELAYA_PATH%"=="" set RELAYA_PATH=%USERPROFILE%\Dev\relaya-ai-relay

if exist "%RELAYA_PATH%" (
    cd /d "%RELAYA_PATH%"
    set WORKSPACE_ROOT=%WORKSPACE%
    pnpm --filter @relaya/agent start
) else (
    echo [ERROR] Relaya 프로젝트를 찾을 수 없습니다: %RELAYA_PATH%
    echo RELAYA_PATH 환경변수를 설정하세요.
    pause
    exit /b 1
)
