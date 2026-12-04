@echo off
setlocal
cd /d "%~dp0"
set "NODE=node"
where node >nul 2>nul
if errorlevel 1 set "NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if "%~1"=="test-local" goto testLocal
if "%~1"=="start-pages" goto startPages
if "%~1"=="build-pages" goto buildPages
if "%~1"=="test-pages" goto testPages
if "%~1"=="start-preview" goto startPreview
if "%~1"=="build-preview" goto buildPreview
if "%~1"=="test-preview" goto testPreview
if "%~1"=="start-studio" goto startStudio
if "%~1"=="test-katalog" goto testCatalog
if "%~1"=="test-sanity" goto testSanity
if "%~1"=="start-sanity" goto startSanity
if "%~1"=="start-offline" goto startOffline
if "%~1"=="build" goto build
if not "%~1"=="" if not "%~1"=="start" exit /b 2
"%NODE%" server/start.mjs
exit /b %errorlevel%
:startSanity
"%NODE%" server/start.mjs --sanity
exit /b %errorlevel%
:startPages
"%NODE%" node_modules/@angular/cli/bin/ng.js serve
exit /b %errorlevel%
:buildPages
"%NODE%" node_modules/@angular/cli/bin/ng.js build
exit /b %errorlevel%
:testPages
"%NODE%" scripts/pages-test.mjs
exit /b %errorlevel%
:startPreview
"%NODE%" node_modules/@angular/cli/bin/ng.js serve --configuration preview
exit /b %errorlevel%
:buildPreview
"%NODE%" node_modules/@angular/cli/bin/ng.js build --configuration production,preview
exit /b %errorlevel%
:testPreview
"%NODE%" scripts/pages-test.mjs --preview
exit /b %errorlevel%
:startStudio
cd studio
"%NODE%" node_modules/sanity/bin/sanity dev
exit /b %errorlevel%
:startOffline
"%NODE%" server/start.mjs --offline
exit /b %errorlevel%
:testLocal
"%NODE%" scripts/catalog-test.mjs
if errorlevel 1 exit /b %errorlevel%
"%NODE%" scripts/price-test.mjs local
exit /b %errorlevel%
:testCatalog
"%NODE%" scripts/catalog-test.mjs
exit /b %errorlevel%
:testSanity
"%NODE%" scripts/price-test.mjs sanity
exit /b %errorlevel%
:build
"%NODE%" scripts/build.mjs
exit /b %errorlevel%
