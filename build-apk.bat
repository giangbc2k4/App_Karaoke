@echo off
set TEMP=C:\eas-tmp
set TMP=C:\eas-tmp
set EAS_NO_VCS=1
mkdir "C:\eas-tmp" 2>nul
cd /d C:\Users\Jang\Desktop\NewApp
npx eas-cli build --platform android --profile preview --non-interactive --no-wait
pause
