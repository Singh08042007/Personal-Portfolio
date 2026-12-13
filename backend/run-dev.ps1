$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
$vcvars = "C:\Program Files\Microsoft Visual Studio\18\Community\VC\Auxiliary\Build\vcvars64.bat"
$exePath = Join-Path $PSScriptRoot "target\debug\portfolio-backend.exe"

Push-Location $PSScriptRoot
try {
    if (Test-Path $vcvars) {
        cmd.exe /c """$vcvars"" >nul && cargo build --manifest-path Cargo.toml"
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    } else {
        cargo build --manifest-path Cargo.toml
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    }

    & $exePath
} finally {
    Pop-Location
}
