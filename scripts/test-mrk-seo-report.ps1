# Isolated end-to-end fixture; no exporter credentials or API calls.
$ErrorActionPreference = 'Stop'
$fixture = Join-Path ([IO.Path]::GetTempPath()) ('mrk-report-test-' + [guid]::NewGuid())
$site = 'https://mrkremovalsadelaide.com.au/'
$headers = 'clicks,impressions,ctr,ctr_percent,position'
$property = Join-Path $fixture 'property'
function Assert($Condition, [string]$Message) { if (!$Condition) { throw $Message } }
try {
    New-Item -ItemType Directory -Path $property -Force | Out-Null
    @{ siteUrl = $site } | ConvertTo-Json | Set-Content (Join-Path $property 'property.json')
    @{ search_type = 'web'; data_state = 'final'; errors = @(); periods = @{
        last_28 = @('2026-11-08','2026-12-05'); previous_28 = @('2026-10-11','2026-11-07'); last_90 = @('2026-09-07','2026-12-05')
    } } | ConvertTo-Json -Depth 4 | Set-Content (Join-Path $fixture 'manifest.json')
    'path,lastSubmitted,lastDownloaded,isPending,isSitemapsIndex,type,warnings,errors',"${site}sitemap.xml,,,False,False,sitemap,1,0" |
        Set-Content (Join-Path $property 'sitemaps.csv')
    foreach ($period in 'last_28','previous_28','last_90') {
        $dest = New-Item -ItemType Directory -Path (Join-Path $property $period)
        $total = if ($period -eq 'previous_28') { '2,10,0.2,20,8' } else { '3,20,0.15,15,12' }
        $headers,$total | Set-Content (Join-Path $dest.FullName 'totals.csv')
        $position = if ($period -eq 'previous_28') { 8 } else { 12 }
        "query,$headers","office removalists adelaide,1,10,0.1,10,$position","mrk removals,2,10,0.2,20,1" |
            Set-Content (Join-Path $dest.FullName 'keywords.csv')
        "page,$headers","${site}office,0,20,0,0,$position" | Set-Content (Join-Path $dest.FullName 'pages.csv')
        "date,$headers","2026-12-04,3,20,0.15,15,12" | Set-Content (Join-Path $dest.FullName 'daily.csv')
        "query,page,$headers" | Set-Content (Join-Path $dest.FullName 'keyword_page.csv')
        "country,$headers" | Set-Content (Join-Path $dest.FullName 'countries.csv')
        "device,$headers" | Set-Content (Join-Path $dest.FullName 'devices.csv')
    }
    $previous = Join-Path $fixture 'old.csv'
    $current = Join-Path $fixture 'new.csv'
    'url,verdict',"${site}office,NEUTRAL" | Set-Content $previous
    'url,verdict',"${site}office,PASS" | Set-Content $current
    $conversions = Join-Path $fixture 'conversions.json'
    '{"periodStart":"2026-11-08","periodEnd":"2026-12-05","channel":"Organic Search","events":{"generate_lead":1}}' |
        Set-Content $conversions
    $runner = Join-Path $PSScriptRoot 'mrk-seo-report.ps1'
    $json = & $runner -ExportRun $fixture -OutputDirectory (Join-Path $fixture 'output') -InspectionCsv $current -PreviousInspectionCsv $previous -ConversionJson $conversions
    $report = Get-Content -LiteralPath $json -Raw | ConvertFrom-Json
    Assert ($report.rolling28Delta.impressions -eq 10 -and $report.rolling28Delta.ctrPercentagePoints -eq -5) 'Unexpected rolling comparison'
    Assert ($report.weekly.Count -eq 4 -and $report.weekly[0].metrics.clicks -eq 3 -and $null -eq $report.weekly[1].metrics) 'Unexpected weekly aggregation'
    Assert ($report.disclosedQueries.last_28.brandCandidate.clicks -eq 2 -and $report.disclosedQueries.last_28.nonBrandCandidate.clicks -eq 1) 'Unexpected brand segmentation'
    Assert ($report.rankingDeclines[0].positionChange -eq 4 -and $report.commercialMovement.Count -eq 1) 'Commercial deterioration not reported'
    Assert ($report.pageOpportunities.Count -eq 1 -and $report.sitemapIssues.Count -eq 1) 'Missing sitemap or opportunity signal'
    Assert ($report.indexingChanges[0].after -eq 'PASS') 'Missing indexing change'
    Assert ($report.conversions.events.generate_lead -eq 1 -and $null -eq $report.conversions.events.phone_click) 'Conversion null/observed counts not preserved'
    $wasRejected = $false
    try { & $runner -ExportRun $fixture -OutputDirectory $PSScriptRoot | Out-Null } catch {
        $wasRejected = $_.Exception.Message -match 'outside the repository'
    }
    Assert $wasRejected 'Output inside project was not rejected'
    'MRK reporting fixture passed.'
} finally {
    $known = [IO.Path]::GetFullPath($fixture)
    if ($known -eq $fixture -and (Split-Path -Leaf $known) -match '^mrk-report-test-[a-f0-9-]{36}$' -and (Test-Path -LiteralPath $known)) {
        Remove-Item -LiteralPath $known -Recurse
    }
}
