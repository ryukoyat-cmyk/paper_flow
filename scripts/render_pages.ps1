# PDF pages -> PNG using the built-in Windows PDF renderer (no network, no install).
#   powershell -File render_pages.ps1 -Pdf <file> -Out <folder> -Pages 6,7,8 [-Width 1400]
# Crop one figure (single page): add -Crop "x1,y1,x2,y2" -Name fig1 . Coordinates are pixels at the chosen -Width.
param([Parameter(Mandatory)][string]$Pdf, [Parameter(Mandatory)][string]$Out, [Parameter(Mandatory)][string]$Pages, [int]$Width = 1400, [string]$Crop, [string]$Name = 'crop')
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Data.Pdf.PdfDocument, Windows.Data.Pdf, ContentType = WindowsRuntime]
$methods = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 }
$asTaskOp = $methods | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
$asTaskAction = $methods | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction' } | Select-Object -First 1
function Wait-Op($op, [type]$type) { $t = $asTaskOp.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(); $t.Result }

New-Item -ItemType Directory -Force $Out | Out-Null
$OutPath = (Resolve-Path $Out).Path
$file = Wait-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync((Resolve-Path -LiteralPath $Pdf).Path)) ([Windows.Storage.StorageFile])
$doc = Wait-Op ([Windows.Data.Pdf.PdfDocument]::LoadFromFileAsync($file)) ([Windows.Data.Pdf.PdfDocument])
$folder = Wait-Op ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync($OutPath)) ([Windows.Storage.StorageFolder])
foreach ($n in ($Pages -split ',' | ForEach-Object { [int]$_ })) {
  $page = $doc.GetPage($n - 1)
  $png = Wait-Op ($folder.CreateFileAsync("p$n.png", [Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])
  $stream = Wait-Op ($png.OpenAsync([Windows.Storage.FileAccessMode]::ReadWrite)) ([Windows.Storage.Streams.IRandomAccessStream])
  $opt = New-Object Windows.Data.Pdf.PdfPageRenderOptions
  $opt.DestinationWidth = $Width
  $asTaskAction.Invoke($null, @($page.RenderToStreamAsync($stream, $opt))).Wait()
  $stream.Dispose(); $page.Dispose()
  Write-Output "$OutPath\p$n.png"
  if ($Crop) {
    Add-Type -AssemblyName System.Drawing
    $c = $Crop -split ',' | ForEach-Object { [int]$_ }
    $src = [System.Drawing.Bitmap]::FromFile("$OutPath\p$n.png")
    $rect = New-Object System.Drawing.Rectangle $c[0], $c[1], ($c[2] - $c[0]), ($c[3] - $c[1])
    $cut = $src.Clone($rect, $src.PixelFormat)
    $cut.Save("$OutPath\$Name.png", [System.Drawing.Imaging.ImageFormat]::Png)
    $cut.Dispose(); $src.Dispose()
    Write-Output "$OutPath\$Name.png"
  }
}
Write-Output "total pages: $($doc.PageCount)"
