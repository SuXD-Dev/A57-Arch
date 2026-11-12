# Generates temporary placeholder art for OneOS Arch (icon + banner) and the
# Android launcher resources. Replace with the final hand-made artwork later.
# Usage: powershell -ExecutionPolicy Bypass -File art\generate-placeholder-art.ps1
Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = 'Stop'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$appRoot = Split-Path -Parent $scriptDir
$resDir = Join-Path $appRoot 'app\src\main\res'

function New-Canvas([int]$w, [int]$h) {
    $bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)
    return @($bmp, $g)
}

function New-Grad {
    param(
        [System.Drawing.PointF]$p1,
        [System.Drawing.PointF]$p2,
        [string[]]$hexes,
        [float[]]$positions,
        [int[]]$alphas = @()
    )
    $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($p1, $p2, [System.Drawing.Color]::White, [System.Drawing.Color]::Black)
    $cb = New-Object System.Drawing.Drawing2D.ColorBlend($hexes.Count)
    for ($i = 0; $i -lt $hexes.Count; $i++) {
        $c = [System.Drawing.ColorTranslator]::FromHtml($hexes[$i])
        $a = 255
        if ($alphas.Count -gt $i) { $a = $alphas[$i] }
        $cb.Colors[$i] = [System.Drawing.Color]::FromArgb($a, $c.R, $c.G, $c.B)
        $cb.Positions[$i] = $positions[$i]
    }
    $brush.InterpolationColors = $cb
    return $brush
}

function New-RoundPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
    $p = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = 2 * $r
    $p.AddArc($x, $y, $d, $d, 180, 90)
    $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
    $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
    $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
    $p.CloseFigure()
    return $p
}

function Add-Glow([System.Drawing.Graphics]$g, [float]$cx, [float]$cy, [float]$rx, [float]$ry, [string]$hex, [int]$alpha) {
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddEllipse($cx - $rx, $cy - $ry, 2 * $rx, 2 * $ry)
    $brush = New-Object System.Drawing.Drawing2D.PathGradientBrush($path)
    $c = [System.Drawing.ColorTranslator]::FromHtml($hex)
    $brush.CenterColor = [System.Drawing.Color]::FromArgb($alpha, $c.R, $c.G, $c.B)
    $brush.SurroundColors = @([System.Drawing.Color]::FromArgb(0, $c.R, $c.G, $c.B))
    $g.FillPath($brush, $path)
    $brush.Dispose()
    $path.Dispose()
}

function Draw-Grid([System.Drawing.Graphics]$g, [int]$w, [int]$h, [int]$step, [int]$alpha) {
    $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb($alpha, 125, 211, 252), 1.2)
    for ($x = $step; $x -lt $w; $x += $step) { $g.DrawLine($pen, $x, 0, $x, $h) }
    for ($y = $step; $y -lt $h; $y += $step) { $g.DrawLine($pen, 0, $y, $w, $y) }
    $pen.Dispose()
}

function Draw-Emblem {
    param(
        [System.Drawing.Graphics]$g,
        [float]$cx,
        [float]$cy,
        [float]$scale,
        [bool]$withPhoneFill,
        [bool]$withGlow
    )
    $g.TranslateTransform($cx, $cy)
    $g.ScaleTransform($scale, $scale)
    $g.TranslateTransform(-512, -512)

    if ($withGlow) { Add-Glow $g 512 470 330 430 '#38BDF8' 65 }

    $phone = New-RoundPath 326 206 372 612 68
    if ($withPhoneFill) {
        $fill = New-Grad (New-Object System.Drawing.PointF(326, 206)) (New-Object System.Drawing.PointF(698, 818)) @('#14294C', '#0A162B', '#071021') @(0.0, 0.55, 1.0) @(238, 238, 238)
        $g.FillPath($fill, $phone)
        $fill.Dispose()
    }

    $penBrush = New-Grad (New-Object System.Drawing.PointF(326, 206)) (New-Object System.Drawing.PointF(698, 818)) @('#7FE3FF', '#38BDF8', '#1D4ED8') @(0.0, 0.55, 1.0)
    $pen = New-Object System.Drawing.Pen($penBrush, 20)
    $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
    $g.DrawPath($pen, $phone)
    $pen.Dispose()
    $penBrush.Dispose()

    $pill = New-RoundPath 474 236 76 16 8
    $pillBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(175, 147, 221, 255))
    $g.FillPath($pillBrush, $pill)
    $pillBrush.Dispose()
    $pill.Dispose()

    # Stylized Arch Linux peak / "A" without crossbar
    $pts = [System.Drawing.PointF[]]@(
        (New-Object System.Drawing.PointF(512, 286)),
        (New-Object System.Drawing.PointF(652, 650)),
        (New-Object System.Drawing.PointF(562, 650)),
        (New-Object System.Drawing.PointF(512, 552)),
        (New-Object System.Drawing.PointF(462, 650)),
        (New-Object System.Drawing.PointF(372, 650))
    )
    $peak = New-Object System.Drawing.Drawing2D.GraphicsPath
    $peak.AddPolygon($pts)

    $peakFill = New-Grad (New-Object System.Drawing.PointF(350, 260)) (New-Object System.Drawing.PointF(680, 680)) @('#8CE8FF', '#38BDF8', '#2563EB') @(0.0, 0.45, 1.0)
    $g.FillPath($peakFill, $peak)
    $peakFill.Dispose()

    $hl = [System.Drawing.PointF[]]@(
        (New-Object System.Drawing.PointF(512, 300)),
        (New-Object System.Drawing.PointF(512, 552)),
        (New-Object System.Drawing.PointF(466, 636)),
        (New-Object System.Drawing.PointF(392, 636))
    )
    $hlBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(40, 255, 255, 255))
    $g.FillPolygon($hlBrush, $hl)
    $hlBrush.Dispose()

    $peakBrush2 = New-Grad (New-Object System.Drawing.PointF(350, 260)) (New-Object System.Drawing.PointF(680, 680)) @('#8CE8FF', '#38BDF8', '#2563EB') @(0.0, 0.45, 1.0)
    $peakPen = New-Object System.Drawing.Pen($peakBrush2, 22)
    $peakPen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
    $g.DrawPath($peakPen, $peak)
    $peakPen.Dispose()
    $peakBrush2.Dispose()
    $peak.Dispose()

    # Terminal prompt ">_"
    $promptPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(225, 147, 221, 255), 12)
    $promptPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $promptPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $promptPen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
    $g.DrawLines($promptPen, [System.Drawing.PointF[]]@(
        (New-Object System.Drawing.PointF(452, 700)),
        (New-Object System.Drawing.PointF(484, 720)),
        (New-Object System.Drawing.PointF(452, 740))
    ))
    $g.DrawLine($promptPen, 506, 740, 562, 740)
    $promptPen.Dispose()

    $phone.Dispose()
    $g.ResetTransform()
}

function New-IconBitmap([bool]$round) {
    $pair = New-Canvas 1024 1024
    $bmp = $pair[0]
    $g = $pair[1]

    if ($round) {
        $clip = New-Object System.Drawing.Drawing2D.GraphicsPath
        $clip.AddEllipse(0, 0, 1024, 1024)
    } else {
        $clip = New-RoundPath 0 0 1024 1024 224
    }
    $g.SetClip($clip)

    $bg = New-Grad (New-Object System.Drawing.PointF(0, 0)) (New-Object System.Drawing.PointF(0, 1024)) @('#070E1C', '#122443', '#0A152A') @(0.0, 0.56, 1.0)
    $g.FillRectangle($bg, 0, 0, 1024, 1024)
    $bg.Dispose()

    Add-Glow $g 512 430 470 470 '#38BDF8' 85
    Add-Glow $g 760 820 420 380 '#4F46E5' 70
    Add-Glow $g 200 180 320 300 '#0EA5E9' 45
    Draw-Grid $g 1024 1024 64 11

    Draw-Emblem -g $g -cx 512 -cy 512 -scale 1.0 -withPhoneFill $true -withGlow $false

    $border = if ($round) { $p = New-Object System.Drawing.Drawing2D.GraphicsPath; $p.AddEllipse(10, 10, 1004, 1004); $p } else { New-RoundPath 10 10 1004 1004 216 }
    $borderBrush = New-Grad (New-Object System.Drawing.PointF(10, 10)) (New-Object System.Drawing.PointF(1014, 1014)) @('#7FE3FF', '#2563EB') @(0.0, 1.0) @(120, 90)
    $borderPen = New-Object System.Drawing.Pen($borderBrush, 8)
    $g.DrawPath($borderPen, $border)
    $borderPen.Dispose()
    $borderBrush.Dispose()
    $border.Dispose()

    $g.ResetClip()
    $clip.Dispose()
    $g.Dispose()
    return $bmp
}

function New-ForegroundBitmap {
    $pair = New-Canvas 1024 1024
    $bmp = $pair[0]
    $g = $pair[1]
    Draw-Emblem -g $g -cx 512 -cy 512 -scale 0.90 -withPhoneFill $true -withGlow $false
    $g.Dispose()
    return $bmp
}

function New-BannerBitmap {
    $W = 1200
    $H = 480
    $pair = New-Canvas $W $H
    $bmp = $pair[0]
    $g = $pair[1]

    $bg = New-Grad (New-Object System.Drawing.PointF(0, 0)) (New-Object System.Drawing.PointF($W, $H)) @('#050A14', '#0B1830', '#091428') @(0.0, 0.55, 1.0)
    $g.FillRectangle($bg, 0, 0, $W, $H)
    $bg.Dispose()

    Add-Glow $g 930 240 360 330 '#38BDF8' 95
    Add-Glow $g 1090 90 260 240 '#4F46E5' 80
    Add-Glow $g 700 450 320 220 '#0EA5E9' 45
    Add-Glow $g 120 40 260 180 '#1D4ED8' 35

    Draw-Grid $g $W $H 48 10

    # Distant ridge silhouette
    $ridgeFar = [System.Drawing.PointF[]]@(
        (New-Object System.Drawing.PointF(0, 432)),
        (New-Object System.Drawing.PointF(130, 372)),
        (New-Object System.Drawing.PointF(250, 414)),
        (New-Object System.Drawing.PointF(390, 336)),
        (New-Object System.Drawing.PointF(520, 420)),
        (New-Object System.Drawing.PointF(670, 356)),
        (New-Object System.Drawing.PointF(800, 424)),
        (New-Object System.Drawing.PointF(930, 372)),
        (New-Object System.Drawing.PointF(1060, 418)),
        (New-Object System.Drawing.PointF(1200, 360)),
        (New-Object System.Drawing.PointF(1200, 480)),
        (New-Object System.Drawing.PointF(0, 480))
    )
    $ridgeFarBrush = New-Grad (New-Object System.Drawing.PointF(0, 330)) (New-Object System.Drawing.PointF(0, 480)) @('#16325C', '#0A162C') @(0.0, 1.0) @(200, 230)
    $g.FillPolygon($ridgeFarBrush, $ridgeFar)
    $ridgeFarBrush.Dispose()

    # Near ridge on the right half (keeps the left area clean for typography)
    $ridgeNear = [System.Drawing.PointF[]]@(
        (New-Object System.Drawing.PointF(560, 480)),
        (New-Object System.Drawing.PointF(660, 442)),
        (New-Object System.Drawing.PointF(770, 462)),
        (New-Object System.Drawing.PointF(880, 418)),
        (New-Object System.Drawing.PointF(990, 456)),
        (New-Object System.Drawing.PointF(1090, 426)),
        (New-Object System.Drawing.PointF(1200, 452)),
        (New-Object System.Drawing.PointF(1200, 480))
    )
    $ridgeNearBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(235, 6, 14, 28))
    $g.FillPolygon($ridgeNearBrush, $ridgeNear)
    $ridgeNearBrush.Dispose()

    # Soft horizon line on the left for depth
    $linePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(40, 125, 211, 252), 2)
    $g.DrawLine($linePen, 40, 430, 640, 430)
    $linePen.Dispose()

    # Floating particles (deterministic)
    $rand = New-Object System.Random(57)
    for ($i = 0; $i -lt 46; $i++) {
        $px = 620 + $rand.NextDouble() * 560
        $py = 24 + $rand.NextDouble() * 400
        $r = 1.2 + $rand.NextDouble() * 2.6
        $a = 22 + [int]($rand.NextDouble() * 70)
        $dot = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb($a, 125, 211, 252))
        $g.FillEllipse($dot, [float]($px - $r), [float]($py - $r), [float](2 * $r), [float](2 * $r))
        $dot.Dispose()
    }

    # Orbit arcs around the phone
    $arcPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(55, 125, 211, 252), 2)
    $g.DrawArc($arcPen, 760, 46, 380, 380, 200, 120)
    $arcPen.Color = [System.Drawing.Color]::FromArgb(35, 99, 102, 241)
    $g.DrawArc($arcPen, 800, 70, 300, 300, 20, 110)
    $arcPen.Dispose()

    Draw-Emblem -g $g -cx 950 -cy 238 -scale 0.60 -withPhoneFill $true -withGlow $true

    # Subtle frame
    $framePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(60, 125, 211, 252), 3)
    $g.DrawRectangle($framePen, 1.5, 1.5, $W - 3, $H - 3)
    $framePen.Dispose()

    $g.Dispose()
    return $bmp
}

function Resize-Png([System.Drawing.Bitmap]$src, [string]$dst, [int]$w, [int]$h) {
    $dir = Split-Path -Parent $dst
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
    $outBmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($outBmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)
    $attrs = New-Object System.Drawing.Imaging.ImageAttributes
    $attrs.SetWrapMode([System.Drawing.Drawing2D.WrapMode]::TileFlipXY)
    $g.DrawImage($src, (New-Object System.Drawing.Rectangle(0, 0, $w, $h)), 0, 0, $src.Width, $src.Height, [System.Drawing.GraphicsUnit]::Pixel, $attrs)
    $g.Dispose()
    $attrs.Dispose()
    $outBmp.Save($dst, [System.Drawing.Imaging.ImageFormat]::Png)
    $outBmp.Dispose()
}

$icon = New-IconBitmap $false
$iconRound = New-IconBitmap $true
$foreground = New-ForegroundBitmap
$banner = New-BannerBitmap

$iconPath = Join-Path $scriptDir 'placeholder-icon-source.png'
$roundPath = Join-Path $scriptDir 'placeholder-icon-round-source.png'
$fgPath = Join-Path $scriptDir 'placeholder-icon-foreground-source.png'
$bannerPath = Join-Path $scriptDir 'placeholder-banner-source.png'

$icon.Save($iconPath, [System.Drawing.Imaging.ImageFormat]::Png)
$iconRound.Save($roundPath, [System.Drawing.Imaging.ImageFormat]::Png)
$foreground.Save($fgPath, [System.Drawing.Imaging.ImageFormat]::Png)
$banner.Save($bannerPath, [System.Drawing.Imaging.ImageFormat]::Png)

$mipmaps = @(
    @{ d = 'mdpi'; s = 48 },
    @{ d = 'hdpi'; s = 72 },
    @{ d = 'xhdpi'; s = 96 },
    @{ d = 'xxhdpi'; s = 144 },
    @{ d = 'xxxhdpi'; s = 192 }
)
foreach ($m in $mipmaps) {
    $dir = Join-Path $resDir ("mipmap-" + $m.d)
    Resize-Png $icon (Join-Path $dir 'ic_launcher.png') $m.s $m.s
    Resize-Png $iconRound (Join-Path $dir 'ic_launcher_round.png') $m.s $m.s
}

$fgMipmaps = @(
    @{ d = 'mdpi'; s = 108 },
    @{ d = 'hdpi'; s = 162 },
    @{ d = 'xhdpi'; s = 216 },
    @{ d = 'xxhdpi'; s = 324 },
    @{ d = 'xxxhdpi'; s = 432 }
)
foreach ($m in $fgMipmaps) {
    $dir = Join-Path $resDir ("drawable-" + $m.d)
    Resize-Png $foreground (Join-Path $dir 'ic_launcher_foreground.png') $m.s $m.s
}

$icon.Dispose()
$iconRound.Dispose()
$foreground.Dispose()
$banner.Dispose()

Write-Output "Placeholder art generated:"
Write-Output "  $iconPath"
Write-Output "  $roundPath"
Write-Output "  $fgPath"
Write-Output "  $bannerPath"
Write-Output "  $resDir\mipmap-*\{ic_launcher,ic_launcher_round}.png"
Write-Output "  $resDir\drawable-*\ic_launcher_foreground.png"
