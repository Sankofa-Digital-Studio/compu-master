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
    Write-Host "Using the provided access token for this process only."
    $env:SUPABASE_ACCESS_TOKEN = $AccessToken
  } elseif ($env:SUPABASE_ACCESS_TOKEN) {
    Write-Host "Using SUPABASE_ACCESS_TOKEN from the current environment."
  } else {
    throw "Non-interactive setup requires -AccessToken or SUPABASE_ACCESS_TOKEN."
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
