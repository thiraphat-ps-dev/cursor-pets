#!/bin/bash
# Usage: mac.sh arm64|x64. Mounts the disk image, checks the signature, opens the app and moves the real pointer.
set -euo pipefail
mkdir -p check
cat > /tmp/pointer.swift <<'S'
import CoreGraphics
import Foundation
if CommandLine.arguments.count > 1 { let p = CGPoint(x: 600, y: 420)
  for i in 0..<10 { CGWarpMouseCursorPosition(CGPoint(x: 560 + 4 * Double(i), y: 420)); usleep(50_000) }
  CGWarpMouseCursorPosition(p); usleep(400_000)
  for k in [CGEventType.leftMouseDown, .leftMouseUp] { CGEvent(mouseEventSource: nil, mouseType: k, mouseCursorPosition: p, mouseButton: .left)?.post(tap: .cghidEventTap); usleep(80_000) }
  exit(0) }
for i in 0..<220 { let t = Double(i) / 20
  CGWarpMouseCursorPosition(CGPoint(x: 420 + 240 * cos(t), y: 380 + 130 * sin(t * 1.7))); usleep(50_000)
  if i == 90 { CGEvent(scrollWheelEvent2Source: nil, units: .line, wheelCount: 1, wheel1: -3, wheel2: 0, wheel3: 0)?.post(tap: .cghidEventTap) } }
S
swiftc -o /tmp/pointer /tmp/pointer.swift
arch=$1
hdiutil attach "dist/Cursor-Pets-mac-$arch.dmg" -nobrowse -mountpoint "/tmp/m-$arch" >/dev/null
rm -rf "/tmp/a-$arch"; mkdir "/tmp/a-$arch"; cp -R "/tmp/m-$arch/Cursor Pets.app" "/tmp/a-$arch/"; hdiutil detach "/tmp/m-$arch" >/dev/null
app="/tmp/a-$arch/Cursor Pets.app"
codesign --verify --deep --strict "$app"; codesign -dv "$app" 2>&1 | grep -E 'Signature|Identifier'
echo "needs macOS $(plutil -extract LSMinimumSystemVersion raw "$app/Contents/Info.plist"), $(lipo -archs "$app/Contents/MacOS/Cursor Pets")"
/tmp/pointer & "$app/Contents/MacOS/Cursor Pets" "--self-test=$PWD/check/$arch" 2> "check/$arch-errors.txt" & pid=$!
sleep 7; screencapture -x "check/$arch-screen.png" || true
for _ in $(seq 30); do [ -e "check/$arch/placing" ] && break; sleep 1; done; sleep 1; screencapture -x "check/$arch-placing.png" || true; /tmp/pointer click; sleep 5; screencapture -x "check/$arch-home.png" || true
for _ in $(seq 40); do kill -0 $pid 2>/dev/null || break; sleep 1; done
if kill -0 $pid 2>/dev/null; then echo "The app did not finish"; kill $pid; exit 1; fi
wait; cat "check/$arch-errors.txt"; if grep -E "TypeError|ReferenceError|UnhandledPromise" "check/$arch-errors.txt"; then echo "The app reported an error"; exit 1; fi
node test/verify.mjs "check/$arch/result.json"
