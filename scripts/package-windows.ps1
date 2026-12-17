$ErrorActionPreference = 'Stop'
$version = (Get-Content -LiteralPath "$PSScriptRoot/../package.json" -Raw | ConvertFrom-Json).version
$target = "$PSScriptRoot/../src-tauri/target/release"
$destination = "$PSScriptRoot/../dist/$version"
$base = "Screeps-PowerToys-$version-x64"
New-Item -ItemType Directory -Path $destination -Force | Out-Null
$assets = [ordered]@{
    "$base.exe" = "$target/screeps-powertoys.exe"
    "$base-en-US.msi" = "$target/bundle/msi/Screeps PowerToys_$($version)_x64_en-US.msi"
    "$base-zh-CN.msi" = "$target/bundle/msi/Screeps PowerToys_$($version)_x64_zh-CN.msi"
}
$checksums = foreach ($name in $assets.Keys) {
    $file = Join-Path $destination $name
    Copy-Item -LiteralPath $assets[$name] -Destination $file
    if ((Get-Item -LiteralPath $file).Length -eq 0) { throw "Empty build output $name" }
    (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant() + '  ' + $name
}
[IO.File]::WriteAllText("$destination/SHA256SUMS.txt", ($checksums -join "`n") + "`n")
$checksums
