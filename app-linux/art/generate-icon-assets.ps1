# Generates the OneA57 launcher PNG mipmaps from the exact OneOS icon artwork
# (art/oneos-icon-source.png, the official OneOS 500x500 icon, unchanged).
# The adaptive icon itself is pure vector XML in res/drawable/ic_launcher_*.xml,
# copied verbatim from the OneOS app-android full flavor.
# OneA57 hero/custom art is hand-made by the project owner and is not generated here.
# Usage: powershell -ExecutionPolicy Bypass -File art\generate-icon-assets.ps1
Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = 'Stop'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$appRoot = Split-Path -Parent $scriptDir
$resDir = Join-Path $appRoot 'app\src\main\res'

$iconSrc = Join-Path $scriptDir 'oneos-icon-source.png'
if (-not (Test-Path $iconSrc)) { throw "Missing OneOS icon source: $iconSrc" }
$icon = [System.Drawing.Bitmap]::FromFile($iconSrc)

function Resize-Png([System.Drawing.Bitmap]$src, [string]$dst, [int]$w, [int]$h, [bool]$circle) {
    $dir = Split-Path -Parent $dst
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
    $outBmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($outBmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)
    if ($circle) { $cp = New-Object System.Drawing.Drawing2D.GraphicsPath; $cp.AddEllipse(0, 0, $w, $h); $g.SetClip($cp) }
    $attrs = New-Object System.Drawing.Imaging.ImageAttributes
    $attrs.SetWrapMode([System.Drawing.Drawing2D.WrapMode]::TileFlipXY)
    $g.DrawImage($src, (New-Object System.Drawing.Rectangle(0, 0, $w, $h)), 0, 0, $src.Width, $src.Height, [System.Drawing.GraphicsUnit]::Pixel, $attrs)
    $g.Dispose()
    $attrs.Dispose()
    $outBmp.Save($dst, [System.Drawing.Imaging.ImageFormat]::Png)
    $outBmp.Dispose()
}

$mipmaps = @(
    @{ d = 'mdpi'; s = 48 },
    @{ d = 'hdpi'; s = 72 },
    @{ d = 'xhdpi'; s = 96 },
    @{ d = 'xxhdpi'; s = 144 },
    @{ d = 'xxxhdpi'; s = 192 }
)
foreach ($m in $mipmaps) {
    $dir = Join-Path $resDir ("mipmap-" + $m.d)
    Resize-Png $icon (Join-Path $dir 'ic_launcher.png') $m.s $m.s $false
    Resize-Png $icon (Join-Path $dir 'ic_launcher_round.png') $m.s $m.s $true
}

$icon.Dispose()
Write-Output "OneA57 launcher PNGs generated from the exact OneOS icon:"
Write-Output "  $resDir\mipmap-*\ic_launcher{,_round}.png"
