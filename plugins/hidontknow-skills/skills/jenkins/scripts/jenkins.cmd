@echo off
rem CMD launcher for the Jenkins CLI. Mirrors scripts/jenkins (POSIX).
setlocal
if not defined JENKINS_URL (
  echo error: JENKINS_URL is not set; set the target Jenkins URL first. 1>&2
  exit /b 78
)
if not defined JENKINS_CLI_MODE set "JENKINS_CLI_MODE=-webSocket"
if not defined JENKINS_JAVA set "JENKINS_JAVA=java"
if defined JENKINS_CLI_JAR (set "JAR=%JENKINS_CLI_JAR%") else (set "JAR=%LOCALAPPDATA%\jenkins-skill\jenkins-cli.jar")

for %%F in ("%JAR%") do if exist "%%~fF" if %%~zF GTR 0 goto run

if defined JENKINS_CLI_JAR_URL (set "JAR_URL=%JENKINS_CLI_JAR_URL%") else (set "JAR_URL=%JENKINS_URL%")
if not defined JENKINS_CLI_JAR_URL if "%JAR_URL:~-1%"=="/" set "JAR_URL=%JAR_URL:~0,-1%"
if not defined JENKINS_CLI_JAR_URL set "JAR_URL=%JAR_URL%/jnlpJars/jenkins-cli.jar"
for %%F in ("%JAR%") do if not exist "%%~dpF" mkdir "%%~dpF"
set "TMPJAR=%JAR%.download.%RANDOM%"
echo jenkins-cli.jar not found; downloading from %JAR_URL% to %JAR% 1>&2
curl.exe -fsSL -o "%TMPJAR%" "%JAR_URL%"
if errorlevel 1 (
  del /q "%TMPJAR%" 2>nul
  echo error: download failed: %JAR_URL% 1>&2
  exit /b 69
)
rem Read the first bytes with delayed expansion: an HTML error page holds < > " that
rem would break a %%-expanded comparison. Only the yes/no result leaves the block.
setlocal EnableDelayedExpansion
set "HEAD="
set /p HEAD=<"!TMPJAR!"
set "ISJAR="
if "!HEAD:~0,2!"=="PK" set "ISJAR=1"
for %%R in ("!ISJAR!") do endlocal & set "ISJAR=%%~R"
if not defined ISJAR (
  del /q "%TMPJAR%" 2>nul
  echo error: %JAR_URL% did not return a JAR ^(check JENKINS_URL, proxy, or login page^) 1>&2
  exit /b 69
)
move /y "%TMPJAR%" "%JAR%" >nul

:run
"%JENKINS_JAVA%" -jar "%JAR%" -s "%JENKINS_URL%" %JENKINS_CLI_MODE% %*
exit /b %errorlevel%
