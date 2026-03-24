; ============================================================
; Coutotech-OS — Inno Setup Installer Script
; ============================================================
; Para compilar: abra este arquivo no Inno Setup Compiler
; Download: https://jrsoftware.org/isdl.php
; ============================================================

#define MyAppName "Coutotech-OS"
#define MyAppVersion "1.0"
#define MyAppPublisher "Coutotech"
#define MyAppURL "https://coutotech.com"
#define MyAppExeName "start.bat"

[Setup]
AppId={{B7AD621D-7FAB-40B7-8279-1AF62CD9A768}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportURL={#MyAppURL}
DefaultDirName={autopf}\CoutotechOS
DefaultGroupName={#MyAppName}
AllowNoIcons=yes
OutputDir=..\dist-installer
OutputBaseFilename=CoutotechOS-Setup
SetupIconFile=coutotech.ico
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=admin
DisableProgramGroupPage=yes
LicenseFile=..\LICENSE.md
UninstallDisplayIcon={app}\coutotech.ico

[Languages]
Name: "brazilianportuguese"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "Criar atalho na Area de Trabalho"; GroupDescription: "Atalhos:"; Flags: checked
Name: "startmenu"; Description: "Criar atalho no Menu Iniciar"; GroupDescription: "Atalhos:"; Flags: checked

[Files]
; Todos os arquivos do pacote CoutotechOS-Local
Source: "..\..\CoutotechOS-Local\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
; Atalho na area de trabalho
Name: "{autodesktop}\Coutotech-OS"; Filename: "{app}\start.bat"; WorkingDir: "{app}"; IconFilename: "{app}\coutotech.ico"; Tasks: desktopicon; Comment: "Iniciar Coutotech-OS"
; Atalho no menu iniciar
Name: "{group}\Coutotech-OS"; Filename: "{app}\start.bat"; WorkingDir: "{app}"; IconFilename: "{app}\coutotech.ico"; Tasks: startmenu
Name: "{group}\Parar Coutotech-OS"; Filename: "{app}\stop.bat"; WorkingDir: "{app}"; IconFilename: "{app}\coutotech.ico"; Tasks: startmenu
Name: "{group}\Desinstalar Coutotech-OS"; Filename: "{uninstallexe}"; Tasks: startmenu

[Run]
; Oferecer iniciar ao final da instalacao
Filename: "{app}\start.bat"; Description: "Iniciar Coutotech-OS agora"; Flags: nowait postinstall skipifsilent shellexec; WorkingDir: "{app}"

[UninstallRun]
; Parar containers antes de desinstalar
Filename: "{app}\stop.bat"; Flags: runhidden waituntilterminated; WorkingDir: "{app}"

[Code]
function InitializeSetup(): Boolean;
var
  ResultCode: Integer;
begin
  Result := True;
  
  // Verificar se Docker esta instalado
  if not Exec('cmd.exe', '/c where docker >nul 2>&1', '', SW_HIDE, ewWaitUntilTerminated, ResultCode) or (ResultCode <> 0) then
  begin
    if MsgBox('O Docker Desktop nao foi encontrado neste computador.' + #13#10 + #13#10 +
              'O Docker Desktop e necessario para rodar o Coutotech-OS.' + #13#10 + #13#10 +
              'Deseja abrir a pagina de download do Docker Desktop?', 
              mbConfirmation, MB_YESNO) = IDYES then
    begin
      ShellExec('open', 'https://docker.com/products/docker-desktop', '', '', SW_SHOWNORMAL, ewNoWait, ResultCode);
    end;
    Result := False;
  end;
end;
