$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$OutDir = "D:\Antigravity\scratch\anatofit\store-release\graphics"
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

function New-SolidBrush([string]$Hex) {
    return New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml($Hex))
}
function New-RoundedPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $r * 2
    $path.AddArc($x, $y, $d, $d, 180, 90)
    $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
    $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
    $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
    $path.CloseFigure()
    return $path
}

function Draw-AnatomyFigure([System.Drawing.Graphics]$g, [float]$cx, [float]$cy, [float]$scale) {
    $glowRed = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(75, 255, 42, 60))
    $glowOrg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(70, 255, 140, 26))
    $redB    = New-SolidBrush "#FF2A3C"
    $orgB    = New-SolidBrush "#FF8C1A"
    $slateB  = New-SolidBrush "#3B4764"

    # Glow halos around engaged chest, abs & quadriceps
    $g.FillEllipse($glowRed, $cx - 88*$scale, $cy - 92*$scale, 176*$scale, 120*$scale)
    $g.FillEllipse($glowRed, $cx - 75*$scale, $cy + 30*$scale, 150*$scale, 145*$scale)
    $g.FillEllipse($glowOrg, $cx - 125*$scale, $cy - 80*$scale, 250*$scale, 95*$scale)

    # Head
    $g.FillEllipse($slateB, $cx - 26*$scale, $cy - 155*$scale, 52*$scale, 56*$scale)
    # Deltoids & Arms (Secondary Orange)
    $g.FillEllipse($orgB, $cx - 96*$scale, $cy - 88*$scale, 38*$scale, 86*$scale)
    $g.FillEllipse($orgB, $cx + 58*$scale, $cy - 88*$scale, 38*$scale, 86*$scale)
    $g.FillEllipse($slateB, $cx - 102*$scale, $cy - 4*$scale, 28*$scale, 76*$scale)
    $g.FillEllipse($slateB, $cx + 74*$scale, $cy - 4*$scale, 28*$scale, 76*$scale)

    # Pectorals & Core Abs (Primary Crimson Red)
    $pecL = New-RoundedPath ($cx - 56*$scale) ($cy - 90*$scale) (52*$scale) (44*$scale) (12*$scale)
    $pecR = New-RoundedPath ($cx + 4*$scale)  ($cy - 90*$scale) (52*$scale) (44*$scale) (12*$scale)
    $abs  = New-RoundedPath ($cx - 38*$scale) ($cy - 40*$scale) (76*$scale) (72*$scale) (14*$scale)
    $g.FillPath($redB, $pecL)
    $g.FillPath($redB, $pecR)
    $g.FillPath($redB, $abs)

    # Quadriceps (Primary Crimson Red) & Calves (Secondary Orange)
    $quadL = New-RoundedPath ($cx - 52*$scale) ($cy + 40*$scale) (44*$scale) (102*$scale) (18*$scale)
    $quadR = New-RoundedPath ($cx + 8*$scale)  ($cy + 40*$scale) (44*$scale) (102*$scale) (18*$scale)
    $g.FillPath($redB, $quadL)
    $g.FillPath($redB, $quadR)

    $calfL = New-RoundedPath ($cx - 46*$scale) ($cy + 148*$scale) (34*$scale) (88*$scale) (14*$scale)
    $calfR = New-RoundedPath ($cx + 12*$scale) ($cy + 148*$scale) (34*$scale) (88*$scale) (14*$scale)
    $g.FillPath($orgB, $calfL)
    $g.FillPath($orgB, $calfR)
}

function Save-Icon([int]$Size, [string]$FileName) {
    $bmp = New-Object System.Drawing.Bitmap($Size, $Size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.Clear([System.Drawing.ColorTranslator]::FromHtml("#090B10"))
    $borderPen = New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml("#FF2A3C"), [math]::Max(2, $Size * 0.025))
    $rectPath = New-RoundedPath ($Size*0.04) ($Size*0.04) ($Size*0.92) ($Size*0.92) ($Size*0.18)
    $g.FillPath((New-SolidBrush "#121620"), $rectPath)
    $g.DrawPath($borderPen, $rectPath)
    Draw-AnatomyFigure $g ($Size * 0.5) ($Size * 0.47) ($Size / 470.0)
    $bmp.Save("$OutDir\$FileName", [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose(); $bmp.Dispose()
}

Save-Icon 512 "icon-512x512.png"
Save-Icon 114 "icon-114x114.png"

function Save-Banner([int]$W, [int]$H, [string]$FileName) {
    $bmp = New-Object System.Drawing.Bitmap($W, $H)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit
    $g.Clear([System.Drawing.ColorTranslator]::FromHtml("#090B10"))

    $card = New-RoundedPath ($W*0.03) ($H*0.06) ($W*0.94) ($H*0.88) 28
    $g.FillPath((New-SolidBrush "#121620"), $card)
    $g.DrawPath((New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml("#2A334A"), 3)), $card)

    $fKicker = New-Object System.Drawing.Font("Segoe UI", [math]::Round($H*0.042), [System.Drawing.FontStyle]::Bold)
    $fTitle  = New-Object System.Drawing.Font("Segoe UI", [math]::Round($H*0.105), [System.Drawing.FontStyle]::Bold)
    $fSub    = New-Object System.Drawing.Font("Segoe UI", [math]::Round($H*0.046), [System.Drawing.FontStyle]::Regular)

    $g.DrawString("ZERO EQUIPMENT · KIDS, ADULTS & SENIORS 60+", $fKicker, (New-SolidBrush "#FF8C1A"), ($W*0.07), ($H*0.18))
    $g.DrawString("AnatoFit 3D", $fTitle, (New-SolidBrush "#FFFFFF"), ($W*0.07), ($H*0.26))
    $g.DrawString("Home Workout Guide", $fTitle, (New-SolidBrush "#FF2A3C"), ($W*0.07), ($H*0.41))
    $g.DrawString("See Every Primary & Stabilizer Muscle Glow in Real-Time 3D", $fSub, (New-SolidBrush "#C8D1E6"), ($W*0.07), ($H*0.64))
    $g.DrawString("100% Free · Works Offline · Voice Coach & Daily Streaks", $fSub, (New-SolidBrush "#22C55E"), ($W*0.07), ($H*0.74))

    Draw-AnatomyFigure $g ($W * 0.81) ($H * 0.48) ($H / 460.0)

    $bmp.Save("$OutDir\$FileName", [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose(); $bmp.Dispose()
}

Save-Banner 1024 500 "feature-graphic-1024x500.png"
Save-Banner 1280 720 "amazon-banner-1280x720.png"

function Save-Screenshot([string]$FileName, [string]$Kicker, [string]$Headline, [string]$Mode) {
    $W = 1080; $H = 1920
    $bmp = New-Object System.Drawing.Bitmap($W, $H)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit
    $g.Clear([System.Drawing.ColorTranslator]::FromHtml("#090B10"))

    $fKick = New-Object System.Drawing.Font("Segoe UI", 26, [System.Drawing.FontStyle]::Bold)
    $fH1   = New-Object System.Drawing.Font("Segoe UI", 52, [System.Drawing.FontStyle]::Bold)
    $fBody = New-Object System.Drawing.Font("Segoe UI", 30, [System.Drawing.FontStyle]::Bold)
    $fSub  = New-Object System.Drawing.Font("Segoe UI", 25, [System.Drawing.FontStyle]::Regular)
    $fTime = New-Object System.Drawing.Font("Segoe UI", 96, [System.Drawing.FontStyle]::Bold)

    $g.DrawString($Kicker, $fKick, (New-SolidBrush "#FF2A3C"), 72, 84)
    $g.DrawString($Headline, $fH1, (New-SolidBrush "#FFFFFF"), 72, 138)

    if ($Mode -eq "player") {
        $vp = New-RoundedPath 72 260 936 760 36
        $g.FillPath((New-SolidBrush "#121620"), $vp)
        $g.DrawPath((New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml("#2A334A"), 4)), $vp)
        Draw-AnatomyFigure $g 540 615 1.55

        $tCard = New-RoundedPath 72 1060 936 360 36
        $g.FillPath((New-SolidBrush "#121620"), $tCard)
        $g.DrawString("00:45", $fTime, (New-SolidBrush "#FFFFFF"), 375, 1085)
        $g.DrawString("Inhale down · Exhale driving through heels", $fSub, (New-SolidBrush "#C8D1E6"), 215, 1235)

        $btn1 = New-RoundedPath 112 1305 410 92 24
        $btn2 = New-RoundedPath 556 1305 410 92 24
        $g.FillPath((New-SolidBrush "#1A2030"), $btn1)
        $g.FillPath((New-SolidBrush "#FF2A3C"), $btn2)
        $g.DrawString("Pause", $fBody, (New-SolidBrush "#FFFFFF"), 260, 1326)
        $g.DrawString("Next Phase ->", $fBody, (New-SolidBrush "#FFFFFF"), 642, 1326)

        $mCard = New-RoundedPath 72 1460 936 360 36
        $g.FillPath((New-SolidBrush "#121620"), $mCard)
        $g.DrawString("PRIMARY (RED): Quadriceps & Gluteus Maximus", $fBody, (New-SolidBrush "#FF2A3C"), 112, 1520)
        $g.DrawString("SECONDARY (ORANGE): Core Abs & Calves", $fBody, (New-SolidBrush "#FF8C1A"), 112, 1615)
        $g.DrawString("360° Touch Rotation · Native Voice Coach", $fSub, (New-SolidBrush "#22D3EE"), 112, 1710)
    } elseif ($Mode -eq "plan") {
        $sCard = New-RoundedPath 72 260 936 330 36
        $g.FillPath((New-SolidBrush "#121620"), $sCard)
        $g.DrawString("LVL 4 · Posture Guardian", $fBody, (New-SolidBrush "#FFFFFF"), 112, 305)
        $g.DrawString("7-Day Streak!", $fBody, (New-SolidBrush "#FF8C1A"), 690, 305)
        $barBg = New-RoundedPath 112 385 856 34 17
        $barFg = New-RoundedPath 112 385 620 34 17
        $g.FillPath((New-SolidBrush "#1A2030"), $barBg)
        $g.FillPath((New-SolidBrush "#FF2A3C"), $barFg)
        for ($i = 0; $i -lt 7; $i++) {
            $cx = 130 + $i * 124
            $g.FillEllipse((New-SolidBrush "#22C55E"), $cx, 458, 76, 76)
            $g.DrawString("✓", $fBody, (New-SolidBrush "#052E16"), ($cx+21), 471)
        }
        $days = @(
            "Day 1: Full-Body 3D Anatomy Foundation (15m)",
            "Day 2: Active Mobility & Spine Breathwork (8m)",
            "Day 3: Lower-Body & Core Stability (16m)",
            "Day 4: Upper-Body Wall/Floor Push & Towel Row (15m)"
        )
        for ($j = 0; $j -lt $days.Length; $j++) {
            $y = 640 + $j * 270
            $dc = New-RoundedPath 72 $y 936 230 32
            $g.FillPath((New-SolidBrush "#121620"), $dc)
            $g.DrawString($days[$j], $fBody, (New-SolidBrush "#FFFFFF"), 110, ($y+52))
            $g.DrawString("Bodyweight, Chair & Wall Only · Tap Start", $fSub, (New-SolidBrush "#C8D1E6"), 110, ($y+122))
        }
    } else {
        $cards = @(
            @("Kids & Teens (Ages 7-17)", "Fun coordination & posture · Child-safe G-rated mode", "#22D3EE"),
            @("Adults (Ages 18-59)", "Zero-equipment calisthenics, muscle sculpting & core", "#FF2A3C"),
            @("Seniors (Ages 60+)", "Joint-gentle chair & wall strength + fall-prevention balance", "#FF8C1A")
        )
        for ($k = 0; $k -lt 3; $k++) {
            $y = 280 + $k * 360
            $cc = New-RoundedPath 72 $y 936 310 36
            $g.FillPath((New-SolidBrush "#121620"), $cc)
            $g.DrawPath((New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml($cards[$k][2]), 5)), $cc)
            $g.DrawString($cards[$k][0], $fH1, (New-SolidBrush "#FFFFFF"), 116, ($y+64))
            $g.DrawString($cards[$k][1], $fSub, (New-SolidBrush "#C8D1E6"), 116, ($y+168))
        }
        $cta = New-RoundedPath 72 1420 936 150 36
        $g.FillPath((New-SolidBrush "#FF2A3C"), $cta)
        $g.DrawString("Generate My Safe 4-Week Plan ->", $fH1, (New-SolidBrush "#FFFFFF"), 138, 1456)
    }

    $bmp.Save("$OutDir\$FileName", [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose(); $bmp.Dispose()
}

Save-Screenshot "screenshot-1-workout-player-1080x1920.png" "3D MUSCLE HIGHLIGHTING ENGINE" "See Engaged Muscles Live" "player"
Save-Screenshot "screenshot-2-4week-streaks-1080x1920.png" "STREAKS, XP RANKS & 28-DAY PLAN" "Stay Consistent at Home" "plan"
Save-Screenshot "screenshot-3-all-ages-1080x1920.png" "TAILORED FOR EVERY GENERATION" "Safe for Kids, Adults & 60+" "ages"

Get-ChildItem $OutDir | Select-Object Name, Length
