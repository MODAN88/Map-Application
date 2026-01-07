param(
    [string]$ApiBase = "http://localhost:5000/api"
)

$ErrorActionPreference = "Stop"

function Wait-Healthy($url, $retries=20, $delay=2) {
    for ($i=0; $i -lt $retries; $i++) {
        try {
            $code = (Invoke-WebRequest -UseBasicParsing -TimeoutSec 5 -Uri $url).StatusCode
            if ($code -eq 200) { return }
        } catch { }
        Start-Sleep -Seconds $delay
    }
    throw "Service $url not healthy after $retries attempts"
}

Write-Host "Waiting for API..."
Wait-Healthy "$ApiBase/polygons"

Write-Host "Delete all polygons"
Invoke-RestMethod -Method Delete -Uri "$ApiBase/polygons" | Out-Null

Write-Host "Post polygon"
$poly = '{"name":"poly-a","geometry":{"type":"Polygon","coordinates":[[[34.8,32.08],[34.81,32.08],[34.81,32.09],[34.8,32.09],[34.8,32.08]]]}}'
$polyResp = Invoke-RestMethod -Method Post -Uri "$ApiBase/polygons" -ContentType "application/json" -Body $poly
if (-not $polyResp.id) { throw "Polygon POST failed" }

Write-Host "Post objects"
$objs = '[{"name":"obj-a","symbol":"marker","location":{"type":"Point","coordinates":[34.8,32.08]}},{"name":"obj-b","symbol":"marker","location":{"type":"Point","coordinates":[34.81,32.085]}}]'
$objsResp = Invoke-RestMethod -Method Post -Uri "$ApiBase/objects" -ContentType "application/json" -Body $objs
if ($objsResp.Count -lt 2) { throw "Objects POST failed" }

Write-Host "Get polygons"
$polys = Invoke-RestMethod -Method Get -Uri "$ApiBase/polygons"
if ($polys.Count -lt 1) { throw "Polygons GET empty" }

Write-Host "Get objects"
$objects = Invoke-RestMethod -Method Get -Uri "$ApiBase/objects"
if ($objects.Count -lt 2) { throw "Objects GET missing" }

Write-Host "All integration tests PASSED"
