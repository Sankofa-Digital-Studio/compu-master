param(
  [string]$ProjectRef = "mwmijgovvfwezuypvmtc",
  [string]$AccessToken = "",
  [switch]$SkipInstall,
  [switch]$SkipLogin,
  [switch]$SkipDbPush
)

$ErrorActionPreference = "Stop"

Write-Host "Supabase project ref: $ProjectRef"

if (-not $SkipInstall) {
  Write-Host "Installing Supabase CLI as a dev dependency..."
  npm install supabase --save-dev
}

Write-Host "Checking Supabase CLI version..."
npx supabase --version

if (-not $SkipLogin) {
  if ($AccessToken) {
    Write-Host "Starting Supabase login with provided access token."
    npx supabase login --token $AccessToken
  } elseif ($env:SUPABASE_ACCESS_TOKEN) {
    Write-Host "Using SUPABASE_ACCESS_TOKEN from the current environment."
  } else {
    Write-Host "Starting Supabase login. In non-interactive terminals this requires -AccessToken or SUPABASE_ACCESS_TOKEN."
    npx supabase login
  }
}

Write-Host "Linking local repo to Supabase project..."
npx supabase link --project-ref $ProjectRef

if (-not $SkipDbPush) {
  Write-Host "Pushing Supabase migrations..."
  npx supabase db push
}

Write-Host "Supabase setup finished."
Write-Host "Next: add NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY, and SUPABASE_DB_URL to Vercel."
