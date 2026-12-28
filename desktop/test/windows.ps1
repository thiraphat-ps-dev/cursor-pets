# Installs the app silently, opens it, then moves, clicks and scrolls the real mouse.
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force check | Out-Null
Start-Process dist/Cursor-Pets-windows-setup.exe -ArgumentList '/S' -Wait
$exe = Get-ChildItem "$env:LOCALAPPDATA/Programs" -Recurse -Filter 'Cursor Pets.exe' | Select-Object -First 1
if (-not $exe) { throw 'Not installed' }
Get-Process 'Cursor Pets' -ErrorAction SilentlyContinue | Stop-Process -Force
Add-Type -Name Mouse -Namespace Test -MemberDefinition '[DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y); [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint x, uint y, int d, System.UIntPtr e); [StructLayout(LayoutKind.Sequential)] public struct PT { public int X; public int Y; } [DllImport("user32.dll")] public static extern System.IntPtr WindowFromPoint(PT p); [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(System.IntPtr h, out uint id);'
$p = Start-Process $exe.FullName -ArgumentList "--self-test=$PWD/check/x64" -PassThru
for ($i = 0; $i -lt 220 -and -not $p.HasExited; $i++) {
  $t = $i / 20
  [Test.Mouse]::SetCursorPos([int](420 + 240 * [Math]::Cos($t)), [int](380 + 130 * [Math]::Sin($t * 1.7))) | Out-Null
  if ($i -eq 90) { [Test.Mouse]::mouse_event(0x800, 0, 0, -120, [UIntPtr]::Zero) }
  if ($i -eq 130) {
    Add-Type -AssemblyName System.Windows.Forms, System.Drawing
    $s = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $b = New-Object System.Drawing.Bitmap $s.Width, $s.Height
    [System.Drawing.Graphics]::FromImage($b).CopyFromScreen($s.Location, [System.Drawing.Point]::Empty, $s.Size); $b.Save("$PWD/check/x64-screen.png")
  }
  Start-Sleep -Milliseconds 50
}
function Save-Screen($name) {
  $s = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $b = New-Object System.Drawing.Bitmap $s.Width, $s.Height
  [System.Drawing.Graphics]::FromImage($b).CopyFromScreen($s.Location, [System.Drawing.Point]::Empty, $s.Size); $b.Save("$PWD/check/x64-$name.png")
}
# whose window would get a click at the spot where the home goes?
function Test-AppTakesClick { $q = New-Object Test.Mouse+PT; $q.X = 600; $q.Y = 420; $id = 0; [Test.Mouse]::GetWindowThreadProcessId([Test.Mouse]::WindowFromPoint($q), [ref]$id) | Out-Null; $id -eq $p.Id }
for ($i = 0; $i -lt 60 -and -not (Test-Path check/x64/placing); $i++) { Start-Sleep -Milliseconds 500 }
for ($i = 0; $i -le 10; $i++) { [Test.Mouse]::SetCursorPos(560 + 4 * $i, 420) | Out-Null; Start-Sleep -Milliseconds 50 }
Start-Sleep -Milliseconds 500; Save-Screen 'placing'; $during = Test-AppTakesClick
if (-not $during) { throw 'The app does not take the click while the home is being placed' }
[Test.Mouse]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 80; [Test.Mouse]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero)
Start-Sleep -Seconds 5; Save-Screen 'home'
if (Test-AppTakesClick) { throw 'Clicks do not pass through any more after the home was placed' }
Write-Output 'ok   clicks go to the app only while the home is being placed'
# something full screen for a few seconds
for ($i = 0; $i -lt 60 -and -not (Test-Path check/x64/fullscreen); $i++) { Start-Sleep -Milliseconds 500 }
Save-Screen 'before-fullscreen'
$film = Start-Process powershell -PassThru -ArgumentList '-NoProfile', '-Command', 'Add-Type -AssemblyName System.Windows.Forms; $f = New-Object System.Windows.Forms.Form; $f.FormBorderStyle = 0; $f.WindowState = 2; $f.TopMost = $true; $f.BackColor = 0; $t = New-Object System.Windows.Forms.Timer; $t.Interval = 9000; $t.Add_Tick({ $f.Close() }); $t.Start(); $f.Add_Shown({ $f.Activate() }); $f.ShowDialog()'
Start-Sleep -Seconds 4
[Test.Mouse]::SetCursorPos(300, 300) | Out-Null; [Test.Mouse]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 80; [Test.Mouse]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero)
Start-Sleep -Seconds 3; Save-Screen 'fullscreen'
if (-not $p.WaitForExit(40000)) { $p.Kill(); throw 'The app did not finish' }
node test/verify.mjs check/x64/result.json
if ($LASTEXITCODE) { exit $LASTEXITCODE }
