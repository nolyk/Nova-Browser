[Setup]
AppName=NovaBrowser
AppVersion=1.0.0
AppPublisher=nolyk
AppPublisherURL=https://novabrowser.app
DefaultDirName={autopf}\NovaBrowser
DefaultGroupName=NovaBrowser
OutputDir=..\release\installer
OutputBaseFilename=NovaBrowser-1.0.0-Setup
Compression=lzma2/ultra64
SolidCompression=yes
SetupIconFile=..\assets\icons\app-icons\app-icon.ico
UninstallDisplayIcon={app}\NovaBrowser.exe
WizardStyle=modern
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
ArchitecturesInstallIn64BitMode=x64
DisableProgramGroupPage=yes

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; GroupDescription: "Additional shortcuts:"; Flags: checkedonce
Name: "startmenuicon"; Description: "Create a Start Menu shortcut"; GroupDescription: "Additional shortcuts:"; Flags: checkedonce

[Files]
Source: "..\release\NovaBrowser-win32-x64\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autodesktop}\NovaBrowser"; Filename: "{app}\NovaBrowser.exe"; Tasks: desktopicon
Name: "{autostartmenu}\NovaBrowser"; Filename: "{app}\NovaBrowser.exe"; Tasks: startmenuicon
Name: "{group}\NovaBrowser"; Filename: "{app}\NovaBrowser.exe"
Name: "{group}\Uninstall NovaBrowser"; Filename: "{uninstallexe}"

[Run]
Filename: "{app}\NovaBrowser.exe"; Description: "Launch NovaBrowser"; Flags: nowait postinstall skipifsilent

[UninstallDelete]
Type: filesandordirs; Name: "{app}"
