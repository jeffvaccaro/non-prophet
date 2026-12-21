# Non-Prophet — One-Time Android Release Upload Keystore Setup
# Generates C:\Users\jeffv\non-prophet-upload-key.jks (outside the repo) and uploads
# the 4 signing secrets directly to your GitHub repository for cloud .aab builds.
#
# Run in PowerShell from the repo root:
#   powershell -ExecutionPolicy Bypass -File .\scripts\setup-android-release-key.ps1

$ErrorActionPreference = 'Stop'

$Keytool = "C:\Program Files\Eclipse Adoptium\jdk-21.0.11.10-hotspot\bin\keytool.exe"
if (-not (Test-Path $Keytool)) {
  $cmd = Get-Command keytool -ErrorAction SilentlyContinue
  if ($cmd) { $Keytool = $cmd.Source }
}
if (-not (Test-Path $Keytool)) {
  Write-Error "Could not find keytool.exe. Install Temurin JDK 21 or add JDK bin to PATH."
}

$KeystorePath = Join-Path $env:USERPROFILE "non-prophet-upload-key.jks"
$Alias = "nonprophet-upload"

Write-Host ""
Write-Host "=== Non-Prophet Android Release Keystore Setup ===" -ForegroundColor Yellow
Write-Host "Keystore location: $KeystorePath"
Write-Host "IMPORTANT: Save your password AND back up this .jks file in your password manager!" -ForegroundColor Cyan
Write-Host ""

$secPass = Read-Host "Choose a strong keystore password (at least 8 chars)" -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secPass)
$Pass = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)

if ($Pass.Length -lt 6) {
  Write-Error "Password must be at least 6 characters."
}

if (-not (Test-Path $KeystorePath)) {
  $LlcName = Read-Host "Your LLC Legal Name (e.g. Vaccaro Studio LLC)"
  if ([string]::IsNullOrWhiteSpace($LlcName)) { $LlcName = "Non-Prophet Studio LLC" }
  $City = Read-Host "City"
  if ([string]::IsNullOrWhiteSpace($City)) { $City = "Denver" }
  $State = Read-Host "State (2-letter, e.g. CO)"
  if ([string]::IsNullOrWhiteSpace($State)) { $State = "CO" }

  $dname = "CN=$LlcName, OU=Mobile, O=$LlcName, L=$City, ST=$State, C=US"
  Write-Host "Generating RSA-2048 upload keystore..." -ForegroundColor Green
  & $Keytool -genkeypair -v `
    -keystore $KeystorePath `
    -storetype PKCS12 `
    -keyalg RSA `
    -keysize 2048 `
    -validity 10000 `
    -alias $Alias `
    -storepass $Pass `
    -keypass $Pass `
    -dname $dname
  if ($LASTEXITCODE -ne 0) { Write-Error "keytool failed with exit code $LASTEXITCODE" }
} else {
  Write-Host "Existing keystore found at $KeystorePath — reusing it." -ForegroundColor Yellow
}

$b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($KeystorePath))

Write-Host ""
Write-Host "Uploading 4 signing secrets to GitHub Actions (gh secret set)..." -ForegroundColor Green
$b64 | gh secret set ANDROID_KEYSTORE_B64
$Pass | gh secret set ANDROID_KEYSTORE_PASSWORD
$Alias | gh secret set ANDROID_KEY_ALIAS
$Pass | gh secret set ANDROID_KEY_PASSWORD

if ($LASTEXITCODE -ne 0) {
  Write-Error "Failed uploading secrets via gh CLI. Make sure 'gh auth status' is logged in."
}

Write-Host ""
Write-Host "All 4 GitHub Secrets uploaded successfully!" -ForegroundColor Green
Write-Host "Back up $KeystorePath AND your password safely in your password manager right now." -ForegroundColor Yellow
Write-Host ""
$trigger = Read-Host "Trigger your first signed Google Play .aab cloud build right now? (y/n)"
if ($trigger -match '^[Yy]') {
  gh workflow run android-release-aab.yml
  Write-Host "Triggered! Check GitHub -> Actions -> 'Build Signed Android Release (.aab)' in ~2 minutes to download app-release.aab." -ForegroundColor Cyan
}
