/* Instalator HIMERA do OBS: .bat (Windows) -> PowerShell, albo skrypt bash (Mac). Tylko ASCII w skryptach. */
module.exports = (req, res) => {
  const q = req.query || {};
  const w = [1280, 1920, 2560, 3840].includes(+q.w) ? +q.w : 1920;
  const B = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host);
  res.setHeader('Cache-Control', 'no-store');
  if (q.os === 'bat') {
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', 'attachment; filename="Zainstaluj-HIMERA-OBS.bat"');
    return res.end([
      '@echo off',
      'title HIMERA - instalacja do OBS',
      'powershell -NoProfile -ExecutionPolicy Bypass -Command "iex ((New-Object Net.WebClient).DownloadString(\'' + B + '/api/install?os=ps&w=' + w + '\'))"',
      ''
    ].join('\r\n'));
  }
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  if (q.os === 'ps') {
    return res.end([
      "$ErrorActionPreference = 'Stop'",
      "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12",
      "$B = '" + B + "'",
      "Write-Host ''; Write-Host '  HIMERA - instalacja do OBS' -ForegroundColor Red; Write-Host ''",
      "try {",
      "  if (Get-Process obs64, obs32, obs -ErrorAction SilentlyContinue) { Write-Host '  Najpierw zamknij OBS (calkiem), potem uruchom instalator jeszcze raz.' -ForegroundColor Yellow; Read-Host '  Enter, zeby zamknac'; return }",
      "  $wc = New-Object Net.WebClient",
      "  Write-Host '  1/3  Film przejscia BMW -> C:\\HIMERA'",
      "  New-Item -ItemType Directory -Force -Path 'C:\\HIMERA' | Out-Null",
      "  $wc.DownloadFile(\"$B/o/himera-przejscie.webm\", 'C:\\HIMERA\\himera-przejscie.webm')",
      "  Write-Host '  2/3  Sceny HIMERA'",
      "  $obs = Join-Path $env:APPDATA 'obs-studio'; $sc = Join-Path $obs 'basic\\scenes'",
      "  New-Item -ItemType Directory -Force -Path $sc | Out-Null",
      "  $f = Join-Path $sc 'HIMERA.json'; if (Test-Path $f) { Copy-Item $f \"$f.bak\" -Force }",
      "  $wc.DownloadFile(\"$B/api/obs?os=win&w=" + w + "\", $f)",
      "  Write-Host '  3/3  Ustawiam HIMERA jako aktywna kolekcje scen'",
      "  foreach ($n in @('user.ini', 'global.ini')) { $p = Join-Path $obs $n; if (Test-Path $p) { $t = [IO.File]::ReadAllText($p); $t = $t -replace '(?m)^SceneCollection=.*$', 'SceneCollection=HIMERA' -replace '(?m)^SceneCollectionFile=.*$', 'SceneCollectionFile=HIMERA'; [IO.File]::WriteAllText($p, $t) } }",
      "  Write-Host ''; Write-Host '  Gotowe! Otwieram OBS. Kliknij dwa razy Kamera i Gra, zeby wybrac swoje urzadzenia.' -ForegroundColor Green",
      "  $exe = Join-Path $env:ProgramFiles 'obs-studio\\bin\\64bit\\obs64.exe'",
      "  if (Test-Path $exe) { Start-Process -FilePath $exe -WorkingDirectory (Split-Path $exe) }",
      "  else { Write-Host '  Uruchom OBS i wybierz u gory: Kolekcja scen -> HIMERA.' }",
      "} catch { Write-Host ('  Cos poszlo nie tak: ' + $_.Exception.Message) -ForegroundColor Yellow }",
      "Write-Host ''; Read-Host '  Enter, zeby zamknac'",
      ''
    ].join('\r\n'));
  }
  // Mac
  return res.end([
    '#!/bin/bash',
    'B="' + B + '"',
    'echo ""; echo "  HIMERA - instalacja do OBS"; echo ""',
    'if pgrep -xq OBS; then echo "  Najpierw zamknij OBS (Cmd+Q), potem wklej komende jeszcze raz."; exit 1; fi',
    'set -e',
    'echo "  1/3  Film przejscia BMW -> /Users/Shared/HIMERA"',
    'mkdir -p /Users/Shared/HIMERA',
    'curl -fsSL "$B/o/himera-przejscie.webm" -o /Users/Shared/HIMERA/himera-przejscie.webm',
    'echo "  2/3  Sceny HIMERA"',
    'D="$HOME/Library/Application Support/obs-studio"; mkdir -p "$D/basic/scenes"',
    '[ -f "$D/basic/scenes/HIMERA.json" ] && cp "$D/basic/scenes/HIMERA.json" "$D/basic/scenes/HIMERA.json.bak"',
    'curl -fsSL "$B/api/obs?os=mac&w=' + w + '" -o "$D/basic/scenes/HIMERA.json"',
    'echo "  3/3  Ustawiam HIMERA jako aktywna kolekcje scen"',
    'for f in user.ini global.ini; do if [ -f "$D/$f" ]; then sed -i "" -e "s/^SceneCollection=.*/SceneCollection=HIMERA/" -e "s/^SceneCollectionFile=.*/SceneCollectionFile=HIMERA/" "$D/$f"; fi; done',
    'echo ""; echo "  Gotowe! Otwieram OBS. Kliknij dwa razy Kamera i Gra, zeby wybrac swoje urzadzenia."; echo ""',
    'open -a OBS 2>/dev/null || echo "  Uruchom OBS i wybierz u gory: Kolekcja scen -> HIMERA."',
    ''
  ].join('\n'));
};
