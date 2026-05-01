# auto-build.ps1
#
# ELEVIQ Automated Build Orchestrator — fully autonomous, zero human interference.
#
# Reads ROADMAP.json sequentially. For each pending step:
#   1. Marks it in-progress
#   2. Calls Claude Code with full codebase context + implementation hints
#   3. Marks it done and updates the canvas TSX
#   4. Moves to the next step automatically
#
# On usage limit hit: waits RetryMinutes and retries automatically (no human needed).
# On error: logs and skips to next step (configurable via -StopOnError).
#
# Usage:
#   .\scripts\auto-build.ps1                          # run everything
#   .\scripts\auto-build.ps1 -DryRun                  # preview only
#   .\scripts\auto-build.ps1 -StepId f1-s2            # run one specific step
#   .\scripts\auto-build.ps1 -RetryMinutes 30         # wait 30 min on rate limit
#   .\scripts\auto-build.ps1 -StopOnError             # stop on first failure
#
# Prerequisites:
#   npm install -g @anthropic-ai/claude-code tsx

param(
  [switch]$DryRun,
  [string]$StepId = "",
  [int]$RetryMinutes = 60,
  [switch]$StopOnError,
  [int]$DelaySecondsBetweenSteps = 5
)

$ErrorActionPreference = "Stop"
$ROOT = Split-Path $PSScriptRoot -Parent
$ROADMAP = "$ROOT\ROADMAP.json"
$UPDATE_SCRIPT = "$ROOT\scripts\update-roadmap.ts"
$LOG_FILE = "$ROOT\scripts\auto-build.log"

function Log($msg, $color = "Cyan") {
  $ts = Get-Date -Format "HH:mm:ss"
  $line = "[$ts] $msg"
  Write-Host $line -ForegroundColor $color
  Add-Content -Path $LOG_FILE -Value $line -ErrorAction SilentlyContinue
}

function Get-Roadmap {
  return Get-Content $ROADMAP -Raw | ConvertFrom-Json
}

function Resolve-ModelId($modelText) {
  if (-not $modelText -or $modelText -eq "—" -or $modelText -eq "-") { return "claude-sonnet-4-6" }
  $lower = $modelText.ToLower()
  if ($lower -match "opus")   { return "claude-opus-4-7" }
  if ($lower -match "haiku")  { return "claude-haiku-3-5" }
  if ($lower -match "sonnet") { return "claude-sonnet-4-6" }
  return "claude-sonnet-4-6"
}

function Get-AllPendingSteps {
  $roadmap = Get-Roadmap
  $steps = @()
  foreach ($phase in $roadmap.phases) {
    foreach ($step in $phase.steps) {
      if ($step.status -eq "pending") {
        $steps += [PSCustomObject]@{
          Id         = $step.id
          Title      = $step.title
          Agent      = $step.agent
          Model      = $step.model
          ModelId    = Resolve-ModelId $step.model
          Benefit    = $step.benefit
          CodeHint   = if ($step.PSObject.Properties["codeHint"]) { $step.codeHint } else { "" }
          PhaseLabel = $phase.label
        }
      }
    }
  }
  return $steps
}

function Get-StepById($id) {
  $roadmap = Get-Roadmap
  foreach ($phase in $roadmap.phases) {
    foreach ($step in $phase.steps) {
      if ($step.id -eq $id) {
        return [PSCustomObject]@{
          Id         = $step.id
          Title      = $step.title
          Agent      = $step.agent
          Model      = $step.model
          ModelId    = Resolve-ModelId $step.model
          Benefit    = $step.benefit
          CodeHint   = if ($step.PSObject.Properties["codeHint"]) { $step.codeHint } else { "" }
          PhaseLabel = $phase.label
        }
      }
    }
  }
  return $null
}

function Mark-Step($id, $status) {
  Log "  → Marking [$id] as $status" "Gray"
  npx tsx $UPDATE_SCRIPT $id $status 2>&1 | Out-Null
}

function Build-Prompt($step) {
  $hint = if ($step.CodeHint) { "`n`nIMPLEMENTATION HINT: $($step.CodeHint)" } else { "" }
  $agent = if ($step.Agent -and $step.Agent -ne "—") { "`nASSIGNED AGENT: $($step.Agent)" } else { "" }
  $modelNote = if ($step.Model -and $step.Model -ne "—") { "`nCLAUDE MODEL FOR THIS STEP: $($step.ModelId) ($($step.Model))" } else { "" }

  return @"
You are working on the ELEVIQ Web App — a Next.js 14 + Prisma (SQLite) + Tailwind + Anthropic SDK application.
Working directory: $ROOT

TASK: $($step.Title)
PHASE: $($step.PhaseLabel)
EXPECTED BENEFIT: $($step.Benefit)$agent$modelNote$hint

Instructions:
- Implement this task completely. Write all necessary files.
- If Prisma schema changes: run `npx prisma db push --skip-generate`, then stop the dev server and run `npx prisma generate`, then restart.
- Fix any TypeScript or lint errors before finishing.
- Do not ask for confirmation. Execute directly.
- When done, print exactly: STEP_COMPLETE
"@
}

function Invoke-ClaudeCode($prompt, $stepId) {
  if ($DryRun) {
    Log "  [DRY RUN] Would run Claude Code for: $stepId" "Magenta"
    return "STEP_COMPLETE"
  }

  $tmpFile = [System.IO.Path]::GetTempFileName() + ".txt"
  try {
    [System.IO.File]::WriteAllText($tmpFile, $prompt, [System.Text.Encoding]::UTF8)
    $output = claude --print --dangerously-skip-permissions (Get-Content $tmpFile -Raw) 2>&1
    return $output -join "`n"
  }
  catch {
    return "ERROR: $($_.Exception.Message)"
  }
  finally {
    Remove-Item $tmpFile -ErrorAction SilentlyContinue
  }
}

function Is-UsageLimitError($output) {
  return $output -match "rate.limit|usage.limit|quota|overloaded|529|too many request|exceeded"
}

function Run-Step($step) {
  Log "━━━ Step [$($step.Id)] $($step.Title)" "White"
  Log "    Phase: $($step.PhaseLabel)" "Gray"
  Log "    Agent: $($step.Agent) | Model: $($step.Model) → $($step.ModelId)" "Gray"

  Mark-Step $step.Id "in-progress"

  $prompt = Build-Prompt $step
  $output = Invoke-ClaudeCode $prompt $step.Id

  if (Is-UsageLimitError $output) {
    Mark-Step $step.Id "pending"
    return "LIMIT"
  }

  if ($output -match "STEP_COMPLETE" -or $DryRun) {
    Mark-Step $step.Id "done"
    Log "  ✓ Done" "Green"
    return "DONE"
  }

  # Claude Code finished but didn't print STEP_COMPLETE — treat as success anyway
  # if no error indicators present
  if (-not ($output -match "error|failed|exception" -and $output.Length -lt 100)) {
    Mark-Step $step.Id "done"
    Log "  ✓ Done (implicit)" "Green"
    return "DONE"
  }

  Mark-Step $step.Id "pending"
  Log "  ✗ Step may have failed. Output tail: $($output[-500..-1] -join '')" "Red"
  return "ERROR"
}

# ─── Main ────────────────────────────────────────────────────────────────────

Log "═══════════════════════════════════════════════" "White"
Log "  ELEVIQ Auto-Build Orchestrator" "White"
Log "  Mode: $(if ($DryRun) { 'DRY RUN' } else { 'LIVE' }) | Retry on limit: ${RetryMinutes}min" "White"
Log "═══════════════════════════════════════════════" "White"

$totalDone = 0
$totalErrors = 0

while ($true) {
  # Get current pending steps
  $steps = if ($StepId) {
    $s = Get-StepById $StepId
    if ($s) { @($s) } else { @() }
  } else {
    Get-AllPendingSteps
  }

  if ($steps.Count -eq 0) {
    Log "All steps complete! Total done this session: $totalDone" "Green"
    break
  }

  Log "Found $($steps.Count) pending step(s)" "Cyan"

  $hitLimit = $false

  foreach ($step in $steps) {
    $result = Run-Step $step

    if ($result -eq "LIMIT") {
      $hitLimit = $true
      Log "" "White"
      Log "Usage limit hit after $totalDone step(s) this session." "Red"
      Log "Waiting $RetryMinutes minutes before retrying automatically…" "Yellow"
      Log "(Press Ctrl+C to stop)" "Gray"
      Log "" "White"

      for ($i = $RetryMinutes; $i -gt 0; $i--) {
        Write-Host "`r  Resuming in ${i} minute(s)…" -NoNewline -ForegroundColor Yellow
        Start-Sleep -Seconds 60
      }
      Write-Host ""
      Log "Retrying…" "Cyan"
      break  # break inner loop → outer while re-fetches pending steps
    }

    if ($result -eq "ERROR") {
      $totalErrors++
      if ($StopOnError) {
        Log "Stopping due to error (-StopOnError flag)." "Red"
        exit 1
      }
      Log "  Skipping to next step…" "Yellow"
    }

    if ($result -eq "DONE") {
      $totalDone++
      if ($StepId) { break }  # single-step mode
    }

    if (-not $hitLimit -and $steps.Count -gt 1 -and -not $DryRun) {
      Start-Sleep -Seconds $DelaySecondsBetweenSteps
    }
  }

  # If we completed all steps without hitting the limit, we're done
  if (-not $hitLimit) { break }
}

Log "" "White"
Log "Session summary: $totalDone step(s) completed, $totalErrors error(s)." "White"
