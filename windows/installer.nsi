Unicode true
!include "MUI2.nsh"
Name "Earth Over Time 2 - Living Worlds"
OutFile "EarthOverTime2-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\EarthOverTime2"
InstallDirRegKey HKCU "Software\EarthOverTime2" "InstallDir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
VIProductVersion "2.2.1.0"
VIAddVersionKey "ProductName" "Earth Over Time 2 - Living Worlds"
VIAddVersionKey "CompanyName" "Rajat Thapa"
VIAddVersionKey "FileDescription" "Earth Over Time 2 installer"
VIAddVersionKey "FileVersion" "2.2.1"
VIAddVersionKey "ProductVersion" "2.2.1"
VIAddVersionKey "LegalCopyright" "(c) 2026 Rajat Thapa, MIT licence"
!define MUI_ICON "eot2.ico"
!define MUI_UNICON "eot2.ico"
!define MUI_WELCOMEPAGE_TEXT "This installs Earth Over Time 2 (version 2.2), a 3D time machine through 4.54 billion years of Earth's history.$\r$\n$\r$\nNo administrator rights are needed. The app opens in its own window using Microsoft Edge, which is part of Windows 10 and 11."
!define MUI_FINISHPAGE_RUN "$INSTDIR\EarthOverTime2.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Start Earth Over Time 2"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_LICENSE "LICENSE.txt"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Section "Install"
  nsExec::Exec 'taskkill /F /IM EarthOverTime2.exe'
  Sleep 500
  SetOutPath "$INSTDIR"
  File "EarthOverTime2.exe"
  File "eot2.ico"
  File "LICENSE.txt"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateDirectory "$SMPROGRAMS\Earth Over Time 2"
  CreateShortcut "$SMPROGRAMS\Earth Over Time 2\Earth Over Time 2.lnk" "$INSTDIR\EarthOverTime2.exe" "" "$INSTDIR\eot2.ico"
  CreateShortcut "$SMPROGRAMS\Earth Over Time 2\Uninstall.lnk" "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\Earth Over Time 2.lnk" "$INSTDIR\EarthOverTime2.exe" "" "$INSTDIR\eot2.ico"
  WriteRegStr HKCU "Software\EarthOverTime2" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\EarthOverTime2" "DisplayName" "Earth Over Time 2 - Living Worlds"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\EarthOverTime2" "DisplayVersion" "2.2.1"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\EarthOverTime2" "Publisher" "Rajat Thapa"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\EarthOverTime2" "DisplayIcon" "$INSTDIR\eot2.ico"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\EarthOverTime2" "UninstallString" "$\"$INSTDIR\Uninstall.exe$\""
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\EarthOverTime2" "NoModify" 1
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\EarthOverTime2" "NoRepair" 1
SectionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /F /IM EarthOverTime2.exe'
  Sleep 500
  Delete "$INSTDIR\EarthOverTime2.exe"
  Delete "$INSTDIR\eot2.ico"
  Delete "$INSTDIR\LICENSE.txt"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  Delete "$SMPROGRAMS\Earth Over Time 2\Earth Over Time 2.lnk"
  Delete "$SMPROGRAMS\Earth Over Time 2\Uninstall.lnk"
  RMDir "$SMPROGRAMS\Earth Over Time 2"
  Delete "$DESKTOP\Earth Over Time 2.lnk"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\EarthOverTime2"
  DeleteRegKey HKCU "Software\EarthOverTime2"
SectionEnd
