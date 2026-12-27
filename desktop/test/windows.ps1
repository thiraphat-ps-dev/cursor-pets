# Installs the app silently, opens it, then moves, clicks and scrolls the real mouse.
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force check | Out-Null
Start-Process dist/Cursor-Pets-windows-setup.exe -ArgumentList '/S' -Wait
$exe = Get-ChildItem "$env:LOCALAPPDATA/Programs" -Recurse -Filter 'Cursor Pets.exe' | Select-Object -First 1
if (-not $exe) { throw 'Not installed' }
Get-Process 'Cursor Pets' -ErrorAction SilentlyContinue | Stop-Process -Force
Add-Type -Name Mouse -Namespace Test -MemberDefinition '[DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y); [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint x, uint y, int d, System.UIntPtr e);'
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
if (-not $p.WaitForExit(40000)) { $p.Kill(); throw 'The app did not finish' }
node test/verify.mjs check/x64/result.json
if ($LASTEXITCODE) { exit $LASTEXITCODE }
