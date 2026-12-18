<#
.SYNOPSIS
PowerShell runner for standalone skill repository dat-csv-encoding-messy-dates-fixer.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/dat-csv-encoding-messy-dates-fixer'
)

$ErrorActionPreference = 'Stop'
$SkillId = '217'
$SkillSlug = 'dat-csv-encoding-messy-dates-fixer'
$RepoUrl = 'https://github.com/vbc-official/dat-csv-encoding-messy-dates-fixer.git'

$RequiredInputs = @(
    @{ Field = 'Raw CSV File Path'; Detail = 'Path to the problematic CSV or TSV file.' },
    @{ Field = 'Source Origin / Locale'; Detail = 'System or country that generated the export (if known).' },
    @{ Field = 'Target Output Format'; Detail = 'Clean UTF-8 CSV, Parquet, or direct DataFrame ingestion.' },
    @{ Field = 'Ambiguous Date Policy'; Detail = 'Preferred fallback (MDY vs DMY) when a column has zero unambiguous rows.' }
)
$Checklist = @(
    'Encoding, delimiter, and locale diagnostic report.',
    'Reproducible Python/Polars cleaning script handling BOM, numbers, and dates.',
    'Clean UTF-8, ISO-8601 CSV or Parquet output file.',
    'Row-level parse error log confirming zero silent data loss.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Resolving UTF-8 BOM, Locale Decimals, and Mixed Date Formats in CSVs'
            Category = 'Data Analytics & Spreadsheets'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
