# =====================================================
# MELOFY WINDOWS - GITHUB AUTO PUSH AGENT
# Developer: Videsh Karmakar
# Repository: MELOFY-Windows
# =====================================================

$ErrorActionPreference = "Stop"

$RepoPath = $PSScriptRoot
$RemoteURL = "https://github.com/videshkarmakar-hue/MELOFY-Windows.git"
$Branch = "main"
$CheckInterval = 5

Set-Location $RepoPath

Write-Host "============================================"
Write-Host "       MELOFY WINDOWS AUTO PUSH AGENT"
Write-Host "============================================"

# Verify Git
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "Git is not installed!" -ForegroundColor Red
    exit 1
}

# Verify existing repository
if (-not (Test-Path ".git")) {
    Write-Host "Initializing Git repository..."
    git init -b $Branch
    if ($LASTEXITCODE -ne 0) { exit 1 }
}

# Configure developer identity
git config user.name "Videsh Karmakar"
git config user.email "41898282+videshkarmakar-hue@users.noreply.github.com"

# Configure GitHub remote
$Remotes = git remote

if ($Remotes -contains "origin") {
    git remote set-url origin $RemoteURL
} else {
    git remote add origin $RemoteURL
}

# Make sure the correct branch is selected
$CurrentBranch = git branch --show-current

if (-not $CurrentBranch) {
    git checkout -b $Branch
    $CurrentBranch = $Branch
}

Write-Host "Repository connected: $RemoteURL"
Write-Host "Branch: $CurrentBranch"
Write-Host "Monitoring interval: $CheckInterval seconds"

# Pull with rebase, then push. Try up to two times total.
function Push-WithRebase {
    param([int]$Attempts = 2)

    for ($attempt = 1; $attempt -le $Attempts; $attempt++) {

        git pull --rebase origin $Branch

        if ($LASTEXITCODE -ne 0) {
            # Undo a stopped rebase so the repo stays usable.
            git rebase --abort 2>$null | Out-Null

            if ($attempt -ge $Attempts) {
                throw "Git pull --rebase failed. Check authentication or branch conflicts."
            }

            Write-Host "Pull or rebase conflict. Retrying..." -ForegroundColor Yellow
            continue
        }

        git push -u origin HEAD

        if ($LASTEXITCODE -eq 0) {
            return
        }

        if ($attempt -ge $Attempts) {
            throw "Git push failed. Check authentication or branch conflicts."
        }

        Write-Host "Push rejected. Retrying after pull --rebase..." -ForegroundColor Yellow
    }
}

# Continuous source-code monitoring
while ($true) {

    try {

        # Stage all source-code changes
        git add -A

        if ($LASTEXITCODE -ne 0) {
            throw "Git staging failed"
        }

        # Check for changes
        git diff --cached --quiet

        if ($LASTEXITCODE -eq 1) {

            $Timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"

            Write-Host "Changes detected!" -ForegroundColor Yellow

            # Automatically commit
            git commit -m "Auto Update: $Timestamp"

            if ($LASTEXITCODE -ne 0) {
                throw "Git commit failed"
            }

            # Pull the latest main (for example, the release workflow's
            # version-bump commit), rebase, then push.
            Push-WithRebase

            Write-Host "Successfully pushed all changes!" -ForegroundColor Green

        }
        elseif ($LASTEXITCODE -eq 0) {

            Write-Host "[$(Get-Date -Format 'HH:mm:ss')] No changes detected."

        }
        else {
            throw "Git change detection failed"
        }

    }
    catch {

        Write-Host "ERROR: $_" -ForegroundColor Red

    }

    Start-Sleep -Seconds $CheckInterval
}
