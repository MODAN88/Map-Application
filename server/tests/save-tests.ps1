param(
    [string]$ApiBase = "http://localhost:5000/api"
)

function Wait-ForApi {
    param([string]$Url, [int]$Retries = 30, [int]$DelaySeconds = 2)
    for ($i=0; $i -lt $Retries; $i++) {
        try {
            Invoke-RestMethod -Method Get -Uri $Url | Out-Null
            return $true
        } catch {
            Start-Sleep -Seconds $DelaySeconds
        }
    }
    return $false
}

Write-Host "Waiting for API health..."
if (-not (Wait-ForApi -Url "$ApiBase/polygons")) { Write-Error "API not responding"; exit 1 }

Write-Host "Reset polygons"
try { Invoke-RestMethod -Method Delete -Uri "$ApiBase/polygons" | Out-Null } catch { Write-Host "Delete polygons returned non-2xx (likely 204)" }

Write-Host "Reset objects"
try { Invoke-RestMethod -Method Delete -Uri "$ApiBase/objects" | Out-Null } catch { Write-Host "Delete objects returned non-2xx (likely 204)" }

$initialPolys = (Invoke-RestMethod -Method Get -Uri "$ApiBase/polygons").Count
$initialObjects = (Invoke-RestMethod -Method Get -Uri "$ApiBase/objects").Count
Write-Host "Initial polygons:" $initialPolys "Initial objects:" $initialObjects

Write-Host "Post polygon A"
$ringA = @(
    @(34.7818,32.0853),
    @(34.7918,32.0853),
    @(34.7918,32.0953),
    @(34.7818,32.0953),
    @(34.7818,32.0853)
)
$polyA = @{ name = "Test Poly A"; geometry = @{ type = "Polygon"; coordinates = @($ringA) } } | ConvertTo-Json -Depth 6
$idA = (Invoke-RestMethod -Method Post -Uri "$ApiBase/polygons" -ContentType "application/json" -Body $polyA).id
if (-not $idA) { throw "Polygon A response missing id" } else { Write-Host "Polygon A id:" $idA }

$afterA = (Invoke-RestMethod -Method Get -Uri "$ApiBase/polygons").Count
if ($afterA -ne ($initialPolys + 1)) { throw "Polygon count mismatch after A: expected $($initialPolys+1) got $afterA" }

Write-Host "Post polygon B"
$ringB = @(
    @(34.7818,32.0953),
    @(34.7918,32.0953),
    @(34.7918,32.1053),
    @(34.7818,32.1053),
    @(34.7818,32.0953)
)
$polyB = @{ name = "Test Poly B"; geometry = @{ type = "Polygon"; coordinates = @($ringB) } } | ConvertTo-Json -Depth 6
$idB = (Invoke-RestMethod -Method Post -Uri "$ApiBase/polygons" -ContentType "application/json" -Body $polyB).id
if (-not $idB) { throw "Polygon B response missing id" } else { Write-Host "Polygon B id:" $idB }

$polys = Invoke-RestMethod -Method Get -Uri "$ApiBase/polygons"
if ($polys.Count -ne ($initialPolys + 2)) { throw "Polygon count mismatch after B: expected $($initialPolys+2) got $($polys.Count)" }

$lastPoly = $polys[-1]
if ($lastPoly.geometry.type -ne "Polygon") { throw "Last polygon type is not Polygon" }
$coords = $lastPoly.geometry.coordinates
$first = $coords[0]
$isPositionPair = ($first -is [System.Array]) -and (@($first).Count -eq 2)
if ($isPositionPair) {
    $ringCount = @($coords).Count
} else {
    $ringCount = @($first).Count
}
Write-Host "Last polygon ring point count:" $ringCount
if ($ringCount -lt 4) { throw "Polygon ring has fewer than 4 points (count=$ringCount)" }

Write-Host "Post objects 2 entries"
$objs = @(
    @{ name = "Obj1"; symbol = "marker"; location = @{ type = "Point"; coordinates = @(@(34.7818,32.0853)) } },
    @{ name = "Obj2"; symbol = "marker"; location = @{ type = "Point"; coordinates = @(@(34.7918,32.0953)) } }
) | ConvertTo-Json -Depth 6
Invoke-RestMethod -Method Post -Uri "$ApiBase/objects" -ContentType "application/json" -Body $objs | Out-Null
Write-Host "Objects POST completed"

$objectsAfter = (Invoke-RestMethod -Method Get -Uri "$ApiBase/objects").Count
if ($objectsAfter -lt ($initialObjects + 2)) { throw "Objects count did not increase by 2 (got $objectsAfter)" }

Write-Host "Delete all objects"
Invoke-RestMethod -Method Delete -Uri "$ApiBase/objects" | Out-Null
$objectsFinal = (Invoke-RestMethod -Method Get -Uri "$ApiBase/objects").Count
if ($objectsFinal -ne 0) { throw "Objects not cleared by DELETE-all (count=$objectsFinal)" }

Write-Host "Post empty object list (expect 400)"
$empty = @() | ConvertTo-Json -Depth 2
$emptyFailed = $false
try {
    Invoke-RestMethod -Method Post -Uri "$ApiBase/objects" -ContentType "application/json" -Body $empty | Out-Null
} catch {
    $emptyFailed = $true
}
if (-not $emptyFailed) { throw "Empty objects POST did not fail as expected" }

Write-Host "All save verification tests PASSED"; exit 0
