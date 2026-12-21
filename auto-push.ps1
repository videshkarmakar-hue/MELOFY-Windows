# MELOFY-WINDOWS - AUTOMATIC GITHUB AUTO PUSH
# Repository: videshkarmakar-hue/MELOFY-Windows

$ErrorActionPreference = "Stop"

$RepoPath = $PSScriptRoot
$RemoteURL = "https://github.com/videshkarmakar-hue/MELOFY-Windows.git"
$Branch = "main"
$Interval = 10

Set-Location $RepoPath

Write-Host "========================================"
Write-Host "       MELOFY WINDOWS AUTO PUSH"
Write-Host "========================================"

# Verify Git installation
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "ERROR: Git is not installed."
    exit 1
}

# Initialize Git if necessary
if (-not (Test-Path ".git")) {
    git init -b $Branch
    if ($LASTEXITCODE -ne 0) { exit 1 }
}

# Configure Git identity
git config user.name "MELOFY Developer"
git config user.email "developer@users.noreply.github.com"

# Connect target GitHub repository
$Remotes = git remote

if ($Remotes -contains "origin") {
    git remote set-url origin $RemoteURL
} else {
    git remote add origin $RemoteURL
}

# Check active branch
$CurrentBranch = git branch --show-current

if (-not $CurrentBranch) {
    git checkout -b $Branch
    $CurrentBranch = $Branch
}

Write-Host "Repository: $RemoteURL"
Write-Host "Branch: $CurrentBranch"
Write-Host "Monitoring every $Interval seconds..."

while ($true) {
    try {
        # Stage every changed, new and deleted file
        git add -A

        if ($LASTEXITCODE -ne 0) {
            throw "Git staging failed."
        }

        # Check for pending changes
        git diff --cached --quiet

        if ($LASTEXITCODE -eq 1) {

            $Timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"

            git commit -m "MELOFY Auto Update: $Timestamp"

            if ($LASTEXITCODE -ne 0) {
                throw "Git commit failed."
            }

            Write-Host "New source changes committed."
            
            # Push automatically
            git push -u origin HEAD

            if ($LASTEXITCODE -ne 0) {
                throw "Git push failed. Check authentication or conflicts."
            }

            Write-Host "SUCCESS: Updates pushed to GitHub!"
        }
        elseif ($LASTEXITCODE -eq 0) {
            Write-Host "[$(Get-Date -Format 'HH:mm:ss')] No new changes."
        }
        else {
            throw "Unable to check Git changes."
        }
    }
    catch {
        Write-Host "ERROR: $_" -ForegroundColor Red
    }

    Start-Sleep -Seconds $Interval
}
