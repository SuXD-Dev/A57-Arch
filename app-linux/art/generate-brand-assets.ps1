# Generates OneA57 brand art in the exact OneOS visual language:
#   - images/onea57-banner-{light,dark}-2x.png  (2400x720 README hero banners)
#   - images/onea57-social-preview.png          (1280x640 GitHub social preview)
# Uses the exact OneOS icon artwork (art/oneos-icon-source.png, unchanged) plus
# the OneA57 wordmark drawn in the OneOS banner layout/colors.
# Usage: powershell -ExecutionPolicy Bypass -File art\generate-brand-assets.ps1
Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = 'Stop'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$appRoot = Split-Path -Parent $scriptDir
$repoRoot = Split-Path -Parent $appRoot
$imagesDir = Join-Path $repoRoot 'images'

$iconSrc = Join-Path $scriptDir 'oneos-icon-source.png'
if (-not (Test-Path $iconSrc)) { throw "Missing OneOS icon source: $iconSrc" }
$icon = [System.Drawing.Bitmap]::FromFile($iconSrc)

function New-RoundPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
    $p = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = 2 * $r
    if ($d -gt $w) { $d = $w }
    if ($d -gt $h) { $d = $h }
    $p.AddArc($x, $y, $d, $d, 180, 90)
    $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
    $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
    $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
    $p.CloseFigure()
    return $p
}

function New-Canvas([int]$w, [int]$h) {
    $bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    $g.Clear([System.Drawing.Color]::Transparent)
    return @($bmp, $g)
}

function New-LinGrad([System.Drawing.PointF]$p1, [System.Drawing.PointF]$p2, [string[]]$hexes) {
    $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($p1, $p2, [System.Drawing.Color]::White, [System.Drawing.Color]::Black)
    $cb = New-Object System.Drawing.Drawing2D.ColorBlend($hexes.Count)
    for ($i = 0; $i -lt $hexes.Count; $i++) {
        $cb.Colors[$i] = [System.Drawing.ColorTranslator]::FromHtml($hexes[$i])
        if ($hexes.Count -eq 1) { $cb.Positions[$i] = 0.0 } else { $cb.Positions[$i] = $i / ($hexes.Count - 1) }
    }
    $brush.InterpolationColors = $cb
    return $brush
}

function Draw-IconAt([System.Drawing.Graphics]$g, [float]$x, [float]$y, [float]$size) {
    $attrs = New-Object System.Drawing.Imaging.ImageAttributes
    $attrs.SetWrapMode([System.Drawing.Drawing2D.WrapMode]::TileFlipXY)
    $g.DrawImage($icon, (New-Object System.Drawing.Rectangle([int]$x, [int]$y, [int]$size, [int]$size)), 0, 0, $icon.Width, $icon.Height, [System.Drawing.GraphicsUnit]::Pixel, $attrs)
    $attrs.Dispose()
}

function Draw-PhoneOneUI([System.Drawing.Graphics]$g, [float]$x, [float]$y, [float]$w, [float]$h) {
    $r = [float]($w * 0.23)
    $body = New-RoundPath $x $y $w $h $r
    $grad = New-LinGrad ([System.Drawing.PointF]::new($x, $y)) ([System.Drawing.PointF]::new($x, ($y + $h))) @('#3B82F6', '#1C5FD6')
    $g.FillPath($grad, $body)
    $grad.Dispose()
    $pad = [float]($w * 0.10)
    $screen = New-RoundPath ($x + $pad) ($y + $pad) ($w - 2 * $pad) ($h - 2 * $pad) ([float]($w * 0.15))
    $sg = New-LinGrad ([System.Drawing.PointF]::new(($x + $pad), ($y + $pad))) ([System.Drawing.PointF]::new(($x + $pad), ($y + $h - $pad))) @('#60A5FA', '#3B82F6')
    $g.FillPath($sg, $screen)
    $sg.Dispose()
    $sp = New-RoundPath ($x + $w * 0.38) ($y + $h * 0.085) ($w * 0.24) ($h * 0.022) ($h * 0.011)
    $white = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(215, 255, 255, 255))
    $g.FillPath($white, $sp)
    $sp.Dispose()
    $barX = $x + $w * 0.20
    $barW = $w * 0.60
    $barH = $h * 0.105
    $barYs = @(0.20, 0.34, 0.48, 0.62)
    $barAlphas = @(230, 175, 150, 120)
    for ($i = 0; $i -lt $barYs.Count; $i++) {
        $bp = New-RoundPath $barX ($y + $h * $barYs[$i]) $barW $barH ($barH * 0.34)
        $b = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb($barAlphas[$i], 224, 242, 254))
        $g.FillPath($b, $bp)
        $b.Dispose()
        $bp.Dispose()
    }
    $white.Dispose()
    $screen.Dispose()
    $body.Dispose()
}

function Draw-PhoneOneA57([System.Drawing.Graphics]$g, [float]$x, [float]$y, [float]$w, [float]$h) {
    $r = [float]($w * 0.16)
    $body = New-RoundPath $x $y $w $h $r
    $grad = New-LinGrad ([System.Drawing.PointF]::new($x, $y)) ([System.Drawing.PointF]::new($x, ($y + $h))) @('#7C6BF2', '#4F46E5')
    $g.FillPath($grad, $body)
    $grad.Dispose()
    $pad = [float]($w * 0.075)
    $screen = New-RoundPath ($x + $pad) ($y + $pad) ($w - 2 * $pad) ($h - 2 * $pad) ([float]($w * 0.10))
    $sg = New-LinGrad ([System.Drawing.PointF]::new(($x + $pad), ($y + $pad))) ([System.Drawing.PointF]::new(($x + $pad), ($y + $h - $pad))) @('#9B8DF7', '#7263EC')
    $g.FillPath($sg, $screen)
    $sg.Dispose()
    $sx = $x + $pad
    $sy = $y + $pad
    $sw = $w - 2 * $pad
    $sh = $h - 2 * $pad
    $divider = New-RoundPath ($sx + $sw * 0.49) ($sy + $sh * 0.06) ($sw * 0.012) ($sh * 0.88) ($sw * 0.006)
    $db = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(150, 237, 233, 254))
    $g.FillPath($db, $divider)
    $divider.Dispose()
    $circ = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(230, 237, 233, 254))
    $g.FillEllipse($circ, ($sx + $sw * 0.10), ($sy + $sh * 0.16), ($sw * 0.20), ($sw * 0.20))
    $l1 = New-RoundPath ($sx + $sw * 0.09) ($sy + $sh * 0.40) ($sw * 0.31) ($sh * 0.035) ($sh * 0.017)
    $g.FillPath($circ, $l1); $l1.Dispose()
    $l2 = New-RoundPath ($sx + $sw * 0.09) ($sy + $sh * 0.48) ($sw * 0.22) ($sh * 0.030) ($sh * 0.015)
    $light = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(160, 237, 233, 254))
    $g.FillPath($light, $l2); $l2.Dispose()
    $r1 = New-RoundPath ($sx + $sw * 0.59) ($sy + $sh * 0.13) ($sw * 0.28) ($sh * 0.032) ($sh * 0.016)
    $g.FillPath($circ, $r1); $r1.Dispose()
    $r2 = New-RoundPath ($sx + $sw * 0.59) ($sy + $sh * 0.20) ($sw * 0.17) ($sh * 0.026) ($sh * 0.013)
    $g.FillPath($light, $r2); $r2.Dispose()
    $tile = New-RoundPath ($sx + $sw * 0.59) ($sy + $sh * 0.34) ($sw * 0.30) ($sh * 0.20) ($sw * 0.05)
    $tileBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(120, 237, 233, 254))
    $g.FillPath($tileBrush, $tile); $tile.Dispose()
    # Arch Linux terminal prompt ">_" on the OneA57 screen
    $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(235, 255, 255, 255), [float]($sw * 0.035))
    $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
    $px = $sx + $sw * 0.12
    $py = $sy + $sh * 0.76
    $q = $sh * 0.055
    $g.DrawLines($pen, [System.Drawing.PointF[]]@(
        [System.Drawing.PointF]::new($px, $py),
        [System.Drawing.PointF]::new(($px + $q), ($py + $q * 0.8)),
        [System.Drawing.PointF]::new($px, ($py + $q * 1.6))
    ))
    $g.DrawLine($pen, [float]($px + $q * 1.35), [float]($py + $q * 1.6), [float]($px + $q * 2.5), [float]($py + $q * 1.6))
    $pen.Dispose()
    $tileBrush.Dispose()
    $light.Dispose()
    $circ.Dispose()
    $db.Dispose()
    $screen.Dispose()
    $body.Dispose()
}

function Draw-CurvedArrow([System.Drawing.Graphics]$g, [System.Drawing.PointF]$p0, [System.Drawing.PointF]$c1, [System.Drawing.PointF]$c2, [System.Drawing.PointF]$p1, [string]$hex, [float]$width) {
    $pen = New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml($hex), $width)
    $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $cap = New-Object System.Drawing.Drawing2D.AdjustableArrowCap(2.6, 2.6, $true)
    $pen.CustomEndCap = $cap
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddBezier($p0, $c1, $c2, $p1)
    $g.DrawPath($pen, $path)
    $path.Dispose()
    $cap.Dispose()
    $pen.Dispose()
}

$lightTheme = @{
    bg = @('#FCFDFE', '#F3F7FD', '#EAF1FB')
    titleA = '#111827'
    titleB = '#1C5FD6'
    line1 = '#1F2937'
    line2 = '#6B7280'
    label = '#111827'
    border = '#E2E8F0'
}
$darkTheme = @{
    bg = @('#0B1220', '#101B31', '#0A1324')
    titleA = '#F8FAFC'
    titleB = '#60A5FA'
    line1 = '#E2E8F0'
    line2 = '#94A3B8'
    label = '#F8FAFC'
    border = '#1E293B'
}

function Draw-CardBackground([System.Drawing.Graphics]$g, [int]$W, [int]$H, [int]$radius, [hashtable]$t) {
    $card = New-RoundPath 0 0 $W $H $radius
    $g.SetClip($card)
    $bg = New-LinGrad ([System.Drawing.PointF]::new(0, 0)) ([System.Drawing.PointF]::new($W, $H)) $t.bg
    $g.FillRectangle($bg, 0, 0, $W, $H)
    $bg.Dispose()
    $glowPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $glowPath.AddEllipse([float]($W * 0.63), [float](-$H * 0.22), [float]($W * 0.50), [float]($H * 1.45))
    $pbg = New-Object System.Drawing.Drawing2D.PathGradientBrush($glowPath)
    $alpha = if ($t.titleA -eq '#111827') { 42 } else { 55 }
    $pbg.CenterColor = [System.Drawing.Color]::FromArgb($alpha, 59, 130, 246)
    $pbg.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 59, 130, 246))
    $g.FillPath($pbg, $glowPath)
    $pbg.Dispose(); $glowPath.Dispose()
    return $card
}

function Draw-Wordmark([System.Drawing.Graphics]$g, [float]$x, [float]$y, [float]$fontPx, [hashtable]$t) {
    $titleFont = New-Object System.Drawing.Font('Segoe UI', $fontPx, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $sf = [System.Drawing.StringFormat]::GenericTypographic
    $brushA = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml($t.titleA))
    $brushB = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml($t.titleB))
    $g.DrawString('One', $titleFont, $brushA, $x, $y, $sf)
    $wOne = $g.MeasureString('One', $titleFont, 10000, $sf).Width
    $g.DrawString('A57', $titleFont, $brushB, ($x + $wOne - $fontPx * 0.09), $y, $sf)
    $titleFont.Dispose(); $brushA.Dispose(); $brushB.Dispose()
}

function Draw-Banner([int]$W, [int]$H, [hashtable]$t, [string]$out) {
    $pair = New-Canvas $W $H
    $bmp = $pair[0]; $g = $pair[1]
    $card = Draw-CardBackground $g $W $H 58 $t

    Draw-IconAt $g 150 152 200
    Draw-Wordmark $g 392 176 118 $t

    $sf = [System.Drawing.StringFormat]::GenericTypographic
    $f1 = New-Object System.Drawing.Font('Segoe UI', 52, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
    $f2 = New-Object System.Drawing.Font('Segoe UI', 36, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
    $br1 = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml($t.line1))
    $br2 = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml($t.line2))
    $g.DrawString('Arch Linux, next to One UI', $f1, $br1, 152, 438, $sf)
    $g.DrawString('Nothing flashed. Switch from an app, come back the same way.', $f2, $br2, 154, 516, $sf)
    $f1.Dispose(); $f2.Dispose(); $br1.Dispose(); $br2.Dispose()

    Draw-PhoneOneUI $g 1410 92 236 512
    Draw-PhoneOneA57 $g 1900 92 318 512
    Draw-CurvedArrow $g ([System.Drawing.PointF]::new(1682, 304)) ([System.Drawing.PointF]::new(1732, 238)) ([System.Drawing.PointF]::new(1796, 250)) ([System.Drawing.PointF]::new(1838, 322)) '#2563EB' 13
    Draw-CurvedArrow $g ([System.Drawing.PointF]::new(1846, 400)) ([System.Drawing.PointF]::new(1806, 470)) ([System.Drawing.PointF]::new(1746, 470)) ([System.Drawing.PointF]::new(1688, 398)) '#6D5AE6' 13

    $labelFont = New-Object System.Drawing.Font('Segoe UI', 44, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $lblBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml($t.label))
    $sfc = New-Object System.Drawing.StringFormat
    $sfc.Alignment = [System.Drawing.StringAlignment]::Center
    $g.DrawString('One UI', $labelFont, $lblBrush, 1528, 626, $sfc)
    $g.DrawString('OneA57', $labelFont, $lblBrush, 2059, 626, $sfc)
    $labelFont.Dispose(); $lblBrush.Dispose(); $sfc.Dispose()

    $g.ResetClip()
    $borderPen = New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml($t.border), 3)
    $g.DrawPath($borderPen, $card)
    $borderPen.Dispose(); $card.Dispose()
    $g.Dispose()
    $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}

function Draw-Social([int]$W, [int]$H, [hashtable]$t, [string]$out) {
    $pair = New-Canvas $W $H
    $bmp = $pair[0]; $g = $pair[1]
    $card = Draw-CardBackground $g $W $H 40 $t

    Draw-IconAt $g 76 84 158
    Draw-Wordmark $g 258 99 96 $t

    $sf = [System.Drawing.StringFormat]::GenericTypographic
    $f1 = New-Object System.Drawing.Font('Segoe UI', 40, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
    $f2 = New-Object System.Drawing.Font('Segoe UI', 27, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
    $br1 = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml($t.line1))
    $br2 = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml($t.line2))
    $g.DrawString('Arch Linux, next to One UI', $f1, $br1, 80, 286, $sf)
    $g.DrawString('Galaxy A57 5G. Nothing flashed.', $f2, $br2, 82, 350, $sf)
    $f1.Dispose(); $f2.Dispose(); $br1.Dispose(); $br2.Dispose()

    Draw-PhoneOneUI $g 742 124 156 388
    Draw-PhoneOneA57 $g 1012 124 210 388
    Draw-CurvedArrow $g ([System.Drawing.PointF]::new(922, 286)) ([System.Drawing.PointF]::new(952, 236)) ([System.Drawing.PointF]::new(986, 240)) ([System.Drawing.PointF]::new(1002, 298)) '#2563EB' 10
    Draw-CurvedArrow $g ([System.Drawing.PointF]::new(1002, 352)) ([System.Drawing.PointF]::new(984, 408)) ([System.Drawing.PointF]::new(950, 408)) ([System.Drawing.PointF]::new(920, 344)) '#6D5AE6' 10

    $labelFont = New-Object System.Drawing.Font('Segoe UI', 28, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $lblBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml($t.label))
    $sfc = New-Object System.Drawing.StringFormat
    $sfc.Alignment = [System.Drawing.StringAlignment]::Center
    $g.DrawString('One UI', $labelFont, $lblBrush, 820, 532, $sfc)
    $g.DrawString('OneA57', $labelFont, $lblBrush, 1117, 532, $sfc)
    $labelFont.Dispose(); $lblBrush.Dispose(); $sfc.Dispose()

    $g.ResetClip()
    $borderPen = New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml($t.border), 2)
    $g.DrawPath($borderPen, $card)
    $borderPen.Dispose(); $card.Dispose()
    $g.Dispose()
    $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}

if (-not (Test-Path $imagesDir)) { New-Item -ItemType Directory -Path $imagesDir -Force | Out-Null }

Draw-Banner 2400 720 $lightTheme (Join-Path $imagesDir 'onea57-banner-light-2x.png')
Draw-Banner 2400 720 $darkTheme (Join-Path $imagesDir 'onea57-banner-dark-2x.png')
Draw-Social 1280 640 $lightTheme (Join-Path $imagesDir 'onea57-social-preview.png')

$icon.Dispose()
Write-Output "OneA57 brand art generated:"
Write-Output "  $imagesDir\onea57-banner-light-2x.png"
Write-Output "  $imagesDir\onea57-banner-dark-2x.png"
Write-Output "  $imagesDir\onea57-social-preview.png"
