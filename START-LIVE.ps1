$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if (Get-NetTCPConnection -LocalPort 8810 -State Listen -ErrorAction SilentlyContinue) { Write-Host 'Cong 8810 dang dung. Dong cua so GOAT Derby cu (MO-GAME) truoc khi mo LIVE.'; exit 1 }
if (-not (Test-Path -LiteralPath 'node_modules/tiktok-live-connector')) { npm ci --no-audit --no-fund; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE } }
$derbyKey = Read-Host 'Nhap SIGN_API_KEY (an ky tu, chi giu trong RAM)' -AsSecureString
$derbyPtr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($derbyKey)
try {
  $env:SIGN_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($derbyPtr)
  Start-Process 'http://127.0.0.1:8810/'
  node server.mjs
} finally {
  Remove-Item Env:SIGN_API_KEY -ErrorAction SilentlyContinue
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($derbyPtr)
}
