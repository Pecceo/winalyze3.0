<#
.SYNOPSIS
  Imposta JAVA_HOME e aggiorna PATH (opzionalmente ANDROID_HOME) per l'utente corrente o a livello di sistema.

.DESCRIPTION
  - Valida il percorso JDK (java.exe presente sotto bin).
  - Imposta JAVA_HOME in modo persistente (Registro) per Utente o Sistema (-System).
  - Prepend %JAVA_HOME%\bin a PATH se mancante (senza duplicati).
  - Aggiorna anche l'ambiente della sessione corrente.
  - Opzionale: imposta ANDROID_HOME/ANDROID_SDK_ROOT e aggiunge platform-tools ed emulator alla PATH.

.PARAMETER JavaHome
  Percorso della cartella JDK. Default:
  C:\Program Files\Eclipse Adoptium\jdk-17.0.17.10-hotspot

.PARAMETER AndroidSdk
  Percorso dell'SDK Android (es. C:\Android\sdk). Facoltativo.

.PARAMETER System
  Se presente, scrive le variabili a livello "Machine" (richiede PowerShell avviato come Amministratore).

.EXAMPLE
  # Utente corrente
  ./scripts/setup-java.ps1 -JavaHome "C:\Program Files\Eclipse Adoptium\jdk-17.0.17.10-hotspot"

.EXAMPLE
  # Aggiunge anche Android SDK
  ./scripts/setup-java.ps1 -JavaHome "C:\Program Files\Eclipse Adoptium\jdk-17.0.17.10-hotspot" -AndroidSdk "C:\Android\sdk"

.EXAMPLE
  # Livello di sistema (Esegui PowerShell come Amministratore)
  ./scripts/setup-java.ps1 -System

#>
[CmdletBinding()]
param(
  [string]$JavaHome = "C:\\Program Files\\Eclipse Adoptium\\jdk-17.0.17.10-hotspot",
  [string]$AndroidSdk = "",
  [switch]$System
)

function Test-Admin {
  try {
    $currentUser = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object Security.Principal.WindowsPrincipal($currentUser)
    return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
  } catch { return $false }
}

function Ensure-DirExists([string]$path) {
  if (-not (Test-Path -LiteralPath $path)) {
    throw "Percorso non trovato: $path"
  }
}

function Ensure-JavaBin([string]$jdkHome) {
  # Rinominato da $home -> $jdkHome per evitare collisione con variabile automatica $HOME (potenzialmente read-only)
  $javaExe = Join-Path $jdkHome 'bin/java.exe'
  if (-not (Test-Path -LiteralPath $javaExe)) {
    throw "java.exe non trovato in: $javaExe"
  }
}

function Set-EnvVar([string]$name, [string]$value, [ValidateSet('User','Machine')] [string]$scope) {
  [Environment]::SetEnvironmentVariable($name, $value, $scope)
}

function Add-ToPathIfMissing([string]$segment, [ValidateSet('User','Machine')] [string]$scope) {
  $current = [Environment]::GetEnvironmentVariable('Path', $scope)
  if ([string]::IsNullOrWhiteSpace($current)) { $current = '' }

  $parts = $current -split ';' | Where-Object { $_ -and $_.Trim() -ne '' }

  $exists = $false
  foreach ($p in $parts) {
    if ($p.Trim().ToLowerInvariant() -eq $segment.Trim().ToLowerInvariant()) { $exists = $true; break }
  }

  if (-not $exists) {
    $newPath = if ($current) { "$segment;" + $current } else { $segment }
    [Environment]::SetEnvironmentVariable('Path', $newPath, $scope)
    Write-Host "PATH ($scope) aggiornato: aggiunto $segment" -ForegroundColor Green
  } else {
    Write-Host "PATH ($scope) già contiene: $segment" -ForegroundColor Yellow
  }
}

try {
  $targetScope = if ($System) { 'Machine' } else { 'User' }
  if ($System -and -not (Test-Admin)) {
    throw "Per -System avvia PowerShell come Amministratore."
  }

  Ensure-DirExists -path $JavaHome
  Ensure-JavaBin -jdkHome $JavaHome

  Write-Host "Imposto JAVA_HOME ($targetScope) -> $JavaHome" -ForegroundColor Cyan
  Set-EnvVar -name 'JAVA_HOME' -value $JavaHome -scope $targetScope

  # Preferire %JAVA_HOME%\bin in PATH per resilienza a cambi futuri
  $javaBinSegment = '%JAVA_HOME%\bin'
  Add-ToPathIfMissing -segment $javaBinSegment -scope $targetScope

  if ($AndroidSdk -and $AndroidSdk.Trim() -ne '') {
    Ensure-DirExists -path $AndroidSdk
    Write-Host "Imposto ANDROID_HOME/ANDROID_SDK_ROOT ($targetScope) -> $AndroidSdk" -ForegroundColor Cyan
    Set-EnvVar -name 'ANDROID_HOME' -value $AndroidSdk -scope $targetScope
    Set-EnvVar -name 'ANDROID_SDK_ROOT' -value $AndroidSdk -scope $targetScope

  Add-ToPathIfMissing -segment '%ANDROID_HOME%\platform-tools' -scope $targetScope
  Add-ToPathIfMissing -segment '%ANDROID_HOME%\emulator' -scope $targetScope
  # Aggiunta per sdkmanager / avdmanager (cmdline-tools latest)
  Add-ToPathIfMissing -segment '%ANDROID_HOME%\cmdline-tools\latest\bin' -scope $targetScope
  }

  # Aggiorna la sessione corrente
  $env:JAVA_HOME = $JavaHome
  if ($env:PATH -notlike "*$JavaHome\bin*") { $env:PATH = "$JavaHome\bin;" + $env:PATH }
  if ($AndroidSdk -and $AndroidSdk.Trim() -ne '') {
    $env:ANDROID_HOME = $AndroidSdk
    $env:ANDROID_SDK_ROOT = $AndroidSdk
    if ($env:PATH -notlike "*$AndroidSdk\platform-tools*") { $env:PATH = "$AndroidSdk\platform-tools;" + $env:PATH }
    if ($env:PATH -notlike "*$AndroidSdk\emulator*") { $env:PATH = "$AndroidSdk\emulator;" + $env:PATH }
    if ($env:PATH -notlike "*$AndroidSdk\cmdline-tools\latest\bin*") { $env:PATH = "$AndroidSdk\cmdline-tools\latest\bin;" + $env:PATH }
  }

  Write-Host "Verifica versione Java (sessione corrente):" -ForegroundColor Cyan
  & "$JavaHome\bin\java.exe" -version
  Write-Host "java nel PATH risolve a:" -ForegroundColor Cyan
  $javaCmd = Get-Command java -ErrorAction SilentlyContinue
  if ($javaCmd) { $javaCmd.Source | Write-Host } else { Write-Host 'java non trovato nel PATH corrente' -ForegroundColor Yellow }

  Write-Host "Operazione completata. Riavvia VS Code/Terminale per propagare le variabili ai nuovi processi." -ForegroundColor Green
  exit 0
}
catch {
  Write-Error $_
  exit 1
}