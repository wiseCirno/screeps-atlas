# Run in an elevated 64-bit PowerShell. The app supplies the two absolute paths.
param(
  [ValidateSet('Install','Remove')][string]$Action = 'Install',
  [Parameter(Mandatory)][string]$Source,
  [Parameter(Mandatory)][string]$Data
)
$ErrorActionPreference = 'Stop'
$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = [Security.Principal.WindowsPrincipal]::new($identity)
if (!$principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  throw 'Run this command as administrator.'
}
$name = 'ScreepsPowerToysMcp'
$root = Join-Path ([Environment]::GetFolderPath('ProgramFiles')) 'Screeps PowerToys MCP'
$target = Join-Path $root 'server.exe'
$sc = Join-Path ([Environment]::SystemDirectory) 'sc.exe'
$acl = Join-Path ([Environment]::SystemDirectory) 'icacls.exe'
$Data = [IO.Path]::GetFullPath($Data)
if (!$Data.EndsWith('\io.github.wisecirno.screepsatlas\mcp',[StringComparison]::OrdinalIgnoreCase)) {throw 'Invalid snapshot path'}
$cmd = '"{0}" --mcp-service --data "{1}"' -f $target,$Data
$old = Get-CimInstance Win32_Service -Filter "Name='$name'"
if ($old -and $old.PathName -ne $cmd) {throw 'Service already registered for a different profile.'}
foreach ($path in $root,$target,$Data) {
  if ((Test-Path -LiteralPath $path) -and ((Get-Item -LiteralPath $path).Attributes -band [IO.FileAttributes]::ReparsePoint)) {throw 'Unexpected link'}
}
if ($old -and $old.StartName -ne 'NT AUTHORITY\LocalService') {throw 'Unexpected service identity'}
if ($old) {Stop-Service -Name $name}
if ($Action -eq 'Remove') {
  if ($old) {
    if (Test-Path -LiteralPath $Data) {
      & $acl $Data /remove:g "NT SERVICE\$name"
      if ($LASTEXITCODE) {throw 'Cannot remove snapshot permission'}
    }
    & $sc delete $name
    if ($LASTEXITCODE) {throw 'Cannot remove service'}
    if (Test-Path -LiteralPath $target) {Remove-Item -LiteralPath $target}
  }
  return
}
if (!(Test-Path -LiteralPath $Data -PathType Container)) {throw 'Enable MCP in the app first'}
[IO.Directory]::CreateDirectory($root) | Out-Null
Copy-Item -LiteralPath $Source -Destination $target -Force
if (!$old) {
  $result = Invoke-CimMethod -ClassName Win32_Service -MethodName Create -Arguments @{
    Name=$name; DisplayName='Screeps PowerToys MCP'; PathName=$cmd; ServiceType=[byte]16
    ErrorControl=[byte]1; StartMode='Automatic'; StartName='NT AUTHORITY\LocalService'
  }
  if ($result.ReturnValue) {throw "Service registration failed ($($result.ReturnValue))"}
}
& $sc sidtype $name unrestricted
if ($LASTEXITCODE) {throw 'Cannot enable service SID'}
& $acl $Data /grant:r "NT SERVICE\${name}:(OI)(CI)RX"
if ($LASTEXITCODE) {throw 'Cannot grant read permission'}
Start-Service -Name $name
Get-Service -Name $name
