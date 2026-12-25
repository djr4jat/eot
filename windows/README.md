# Windows app

`EarthOverTime2-Setup.exe` installs Earth Over Time 2 for the current user. No administrator rights are needed. It adds a Start menu entry, a desktop shortcut and an uninstaller (in Settings → Apps).

The app is the same web app, packed inside `EarthOverTime2.exe`. When you start it, it serves the files on your own computer (`127.0.0.1`, port 47321) and opens them in their own window using Microsoft Edge, or Google Chrome if Edge is missing. Without either browser it opens your default browser. Progress is saved in `%LOCALAPPDATA%\EarthOverTime2\profile`. Wikipedia pictures still need an internet connection.

Windows may show a SmartScreen warning the first time, because the installer is not code-signed. Choose **More info → Run anyway**.

## Building it yourself

1. Install Go 1.22 or newer and NSIS 3.
2. Copy `index.html`, `css`, `js` and `vendor` into `windows/app/`.
3. In `windows/`:
   ```
   go install github.com/akavel/rsrc@latest
   rsrc -manifest app.manifest -ico eot2.ico -arch amd64 -o rsrc_windows_amd64.syso
   GOOS=windows GOARCH=amd64 go build -trimpath -ldflags "-H windowsgui -s -w" -o EarthOverTime2.exe .
   cp ../LICENSE LICENSE.txt
   makensis installer.nsi
   ```

## If it does not start

- The launcher writes `%LOCALAPPDATA%\EarthOverTime2\launcher.log`. It says which browser was used and why it stopped.
- If Windows Security removed the program, open **Windows Security → Virus & threat protection → Protection history** and restore it. Unsigned programs are sometimes flagged by mistake.
- Version 2.2.0 of the launcher stopped its server as soon as Edge opened, so the window said "127.0.0.1 refused to connect". 2.2.1 keeps serving while any window is open.
