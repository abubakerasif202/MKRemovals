[CmdletBinding(DefaultParameterSetName = 'Generate')]
param(
    [Parameter(Mandatory, ParameterSetName = 'Existing')]
    [string]$ExportRun,
    [Parameter(ParameterSetName = 'Generate')]
    [string]$ExporterDirectory = (Join-Path $HOME 'Downloads/gsc-exporter'),
    [Parameter(ParameterSetName = 'Generate')]
    [datetime]$EndDate,
    [string]$InspectionCsv,
    [string]$PreviousInspectionCsv,
    [string]$ConversionJson,
    [string]$OutputDirectory = (Join-Path $HOME 'Downloads/mrk-seo-private')
)

$ErrorActionPreference = 'Stop'
$site = 'https://mrkremovalsadelaide.com.au/'
$projectRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path.TrimEnd('\','/')
$privateRoot = [IO.Path]::GetFullPath($OutputDirectory)
$releaseDatePacific = '2026-12-07'
$columns = [Globalization.CultureInfo]::InvariantCulture

function Assert-OutsideRepo([string]$Path) {
    $fullPath = [IO.Path]::GetFullPath($Path).TrimEnd('\','/')
    if ($fullPath -ieq $projectRoot -or $fullPath.StartsWith($projectRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
        throw 'Keep private exports and optional reports outside the repository.'
    }
    # Reject reparse points rather than following an alias into a checkout or synced destination.
    for ($part = $fullPath; $part; $part = [IO.Path]::GetDirectoryName($part)) {
        if ((Test-Path -LiteralPath $part) -and ((Get-Item -LiteralPath $part -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) {
            throw 'Private report paths must not use junctions or symlinks.'
        }
    }
    return $fullPath
}

function Read-Rows([string]$Path) {
    if (!(Test-Path -LiteralPath $Path -PathType Leaf)) { throw "Missing required export file: $Path" }
    Import-Csv -LiteralPath $Path
}

function Number([string]$Value) {
    [double]::Parse($Value, $columns)
}

function Metrics($Row) {
    if ($null -eq $Row) { return $null }
    [ordered]@{
        clicks = Number $Row.clicks
        impressions = Number $Row.impressions
        ctrPercent = [math]::Round((Number $Row.ctr_percent), 2)
        position = [math]::Round((Number $Row.position), 2)
    }
}

function Query-Metrics($Rows) {
    if (!$Rows.Count) { return $null }
    $impressions = 0; $clicks = 0; $weighted = 0
    foreach ($row in $Rows) {
        $n = Number $row.impressions
        $impressions += $n
        $clicks += Number $row.clicks
        $weighted += $n * (Number $row.position)
    }
    if ($impressions -eq 0) { return $null }
    [ordered]@{ clicks = $clicks; impressions = $impressions; ctrPercent = [math]::Round(100 * $clicks / $impressions, 2); position = [math]::Round($weighted / $impressions, 2) }
}

function Compare-Metrics($Current, $Previous) {
    if ($null -eq $Current -or $null -eq $Previous) { return $null }
    [ordered]@{
        clicks = $Current.clicks - $Previous.clicks
        impressions = $Current.impressions - $Previous.impressions
        ctrPercentagePoints = [math]::Round($Current.ctrPercent - $Previous.ctrPercent, 2)
        positionChange = [math]::Round($Current.position - $Previous.position, 2)
    }
}

function Query-Bucket([string]$Query) {
    if ($Query -match '\b(?:m\W*r\W*k|m\W*k)\b') {
        if ($Query -match '\b(?:removalists?|removals?|moving|adelaide)\b') { return 'brandCandidate' }
        return 'uncertain'
    }
    if ($Query -match '^\s*[\d +()-]{8,}\s*$|@|\bmoe\b|\bmubashar\b|\briaz\b') { return 'uncertain' }
    return 'nonBrandCandidate'
}

function Compare-Position($Current, $Previous, [string]$Key) {
    $prior = @{}
    foreach ($row in $Previous) { $prior[$row.$Key] = $row }
    foreach ($row in $Current) {
        $old = $prior[$row.$Key]
        if ($null -eq $old -or (Number $row.impressions) -lt 5 -or (Number $old.impressions) -lt 5) { continue }
        $delta = [math]::Round((Number $row.position) - (Number $old.position), 2)
        if ([math]::Abs($delta) -ge 3) {
            [ordered]@{ key = $row.$Key; current = Metrics $row; previous = Metrics $old; positionChange = $delta }
        }
    }
}

function Inspection-Map([string]$Path) {
    $items = @{}
    if (!$Path) { return $items }
    $source = Assert-OutsideRepo $Path
    foreach ($row in @(Read-Rows $source)) {
        if (!$row.url.StartsWith($site, [StringComparison]::Ordinal) -or !$row.verdict) { throw 'Inspection CSV requires this property and url, verdict columns.' }
        if ($items.ContainsKey($row.url)) { throw 'Inspection CSV has duplicate URLs.' }
        $items[$row.url] = $row.verdict
    }
    return $items
}


$privateRoot = Assert-OutsideRepo $privateRoot
if (!(Test-Path -LiteralPath $privateRoot -PathType Container)) { New-Item -ItemType Directory -Path $privateRoot | Out-Null }
if ($PSCmdlet.ParameterSetName -eq 'Generate') {
    $exporter = Assert-OutsideRepo $ExporterDirectory
    $out = Join-Path $privateRoot ('raw-' + [guid]::NewGuid().ToString('N'))
    $arguments = @('gsc_export.py', '--site', $site, '--out', $out, '--type', 'web')
    if ($PSBoundParameters.ContainsKey('EndDate')) {
        $finalDay = $EndDate.ToString('yyyy-MM-dd', $columns)
    } else {
        # Reuse the exporter's read-only OAuth client. Never include preliminary rows in the reports.
        $finalDay = & python (Join-Path $PSScriptRoot 'mrk-gsc-final-date.py') $exporter
        if ($LASTEXITCODE -ne 0 -or $finalDay -notmatch '^\d{4}-\d{2}-\d{2}$') {
            throw 'Could not determine the latest final Search Console date; retry or specify an explicitly verified -EndDate.'
        }
    }
    $arguments += @('--end-date', $finalDay)
    Push-Location -LiteralPath $exporter
    try {
        & python @arguments *> (Join-Path $privateRoot ((Split-Path -Leaf $out) + '.log'))
        if ($LASTEXITCODE -ne 0) { throw "Search Console exporter exited with code $LASTEXITCODE; inspect private output." }
    } finally { Pop-Location }
    $runs = @(Get-ChildItem -LiteralPath $out -Directory)
    if ($runs.Count -ne 1) { throw 'Expected exactly one Search Console export run.' }
    $ExportRun = $runs[0].FullName
}
$run = Assert-OutsideRepo $ExportRun
$manifest = Get-Content -Raw -LiteralPath (Join-Path $run 'manifest.json') | ConvertFrom-Json
if ($manifest.search_type -ne 'web' -or $manifest.data_state -ne 'final' -or @($manifest.errors).Count) {
    throw 'Expected a complete, final Web export; inspect the manifest errors.'
}
$property = @(
    Get-ChildItem -LiteralPath $run -Directory | Where-Object {
        $path = Join-Path $_.FullName 'property.json'
        (Test-Path -LiteralPath $path) -and ((Get-Content -Raw -LiteralPath $path | ConvertFrom-Json).siteUrl -ceq $site)
    }
)
if ($property.Count -ne 1) { throw 'Expected exactly one exact MRK Search Console property.' }
$property = $property[0].FullName
$periods = [ordered]@{}
foreach ($name in 'last_28','previous_28','last_90') {
    $base = Join-Path $property $name
    $data = [ordered]@{}
    foreach ($report in 'totals','daily','keywords','pages','keyword_page','devices','countries') {
        $data[$report] = @(Read-Rows (Join-Path $base "$report.csv"))
    }
    if ($data.totals.Count -gt 1) { throw "Expected only one property-level totals row for $name." }
    $periods[$name] = $data
}
$now = $periods.last_28
$before = $periods.previous_28
$totals = [ordered]@{}
foreach ($name in $periods.Keys) { $totals[$name] = Metrics ($periods[$name].totals | Select-Object -First 1) }
$brand = [ordered]@{}
foreach ($name in $periods.Keys) {
    $brand[$name] = [ordered]@{}
    foreach ($bucket in 'brandCandidate','nonBrandCandidate','uncertain') {
        $brand[$name][$bucket] = Query-Metrics @($periods[$name].keywords | Where-Object { (Query-Bucket $_.query) -eq $bucket })
    }
}
$inspection = Inspection-Map $InspectionCsv
$previousInspection = Inspection-Map $PreviousInspectionCsv
$indexChanges = if ($InspectionCsv -and $PreviousInspectionCsv) {
    @($inspection.Keys | Sort-Object | Where-Object { $previousInspection.ContainsKey($_) -and $previousInspection[$_] -ne $inspection[$_] } | ForEach-Object {
        [ordered]@{ url = $_; before = $previousInspection[$_]; after = $inspection[$_] }
    })
}
$periodEnd = [datetime]::ParseExact($manifest.periods.last_28[1], 'yyyy-MM-dd', $columns)
$weeks = @(0..3 | ForEach-Object {
    $weekEnd = $periodEnd.AddDays(-7 * $_).ToString('yyyy-MM-dd', $columns)
    $weekStart = $periodEnd.AddDays(-7 * $_ - 6).ToString('yyyy-MM-dd', $columns)
    $rows = @($now.daily | Where-Object { $_.date -ge $weekStart -and $_.date -le $weekEnd })
    [ordered]@{ start = $weekStart; end = $weekEnd; reportedDays = $rows.Count; metrics = Query-Metrics $rows }
})
$commercialPattern = '\b(?:office|commercial|business relocations?|workplace|workstations?)\b'
$localPattern = '\b(?:glenelg|henley|adelaide hills|stirling|mount barker|adelaide cbd)\b'
$sitemaps = @(Read-Rows (Join-Path $property 'sitemaps.csv'))
$queries = @(Compare-Position $now.keywords $before.keywords 'query')
$pages = @(Compare-Position $now.pages $before.pages 'page')
$conversions = if ($ConversionJson) {
    $conversion = Get-Content -Raw -LiteralPath (Assert-OutsideRepo $ConversionJson) | ConvertFrom-Json
    $events = [ordered]@{}
    foreach ($name in 'phone_click','quote_cta_click','quote_form_start','generate_lead','email_click') {
        $count = $conversion.events.$name
        if ($null -ne $count -and (($count -isnot [int] -and $count -isnot [long]) -or $count -lt 0)) {
            throw "Conversion event counts must be non-negative integers: $name"
        }
        $events[$name] = $count
    }
    if ($conversion.periodStart -cne $manifest.periods.last_28[0] -or $conversion.periodEnd -cne $manifest.periods.last_28[1] -or $conversion.channel -cne 'Organic Search') {
        throw 'Conversions must use the same dates as last_28 and the Organic Search channel.'
    }
    [ordered]@{ period = $manifest.periods.last_28; channel = 'Organic Search'; events = $events }
}
$summary = [ordered]@{
    property = $site
    source = $run
    periods = $manifest.periods
    releasePacificDate = $releaseDatePacific
    attribution = 'Windows overlapping or preceding the release are not release measurements; later windows are observational, not causal.'
    totals = $totals
    comparisonAvailable = ($null -ne $totals.last_28 -and $null -ne $totals.previous_28)
    rolling28Delta = Compare-Metrics $totals.last_28 $totals.previous_28
    weekly = $weeks
    disclosedQueries = $brand
    queryCaveat = 'Query rows are incomplete; nonBrandCandidate means not identified as MRK-branded, not necessarily generic. Do not sum query/page rows into property totals.'
    devices = $now.devices
    countries = $now.countries
    commercialQueries = @($now.keywords | Where-Object query -Match $commercialPattern)
    localQueries = @($now.keywords | Where-Object query -Match $localPattern)
    queryMovement = $queries
    pageMovement = $pages
    commercialMovement = @($queries | Where-Object { $_.key -match $commercialPattern })
    localMovement = @($queries | Where-Object { $_.key -match $localPattern })
    rankingDeclines = @($queries | Where-Object { $_.positionChange -gt 0 })
    pageRankingDeclines = @($pages | Where-Object { $_.positionChange -gt 0 })
    pageOpportunities = @($now.pages | Where-Object { (Number $_.clicks) -eq 0 -and (Number $_.impressions) -ge 10 } | Sort-Object { Number $_.impressions } -Descending)
    queryToPage = $now.keyword_page
    sitemaps = $sitemaps
    sitemapIssues = @($sitemaps | Where-Object { $_.isPending -eq 'True' -or (Number $_.warnings) -gt 0 -or (Number $_.errors) -gt 0 })
    indexing = if ($InspectionCsv) { $inspection } else { $null }
    indexingChanges = if ($InspectionCsv -and $PreviousInspectionCsv) { @($indexChanges | Where-Object { $null -ne $_ }) } else { $null }
    conversions = $conversions
}
$stamp = [datetime]::UtcNow.ToString('yyyyMMddTHHmmssfffffffZ', $columns)
$file = Join-Path $privateRoot "mrk-summary-$stamp.json"
$summary | ConvertTo-Json -Depth 12 | Set-Content -LiteralPath $file -Encoding utf8
Write-Output $file
