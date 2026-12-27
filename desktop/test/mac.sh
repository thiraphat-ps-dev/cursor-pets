#!/bin/bash
# Mounts each disk image, checks the signature, opens the app and moves the real pointer.
set -euo pipefail
mkdir -p check
cat > /tmp/pointer.swift <<'S'
import CoreGraphics
import Foundation
for i in 0..<220 { let t = Double(i) / 20
  CGWarpMouseCursorPosition(CGPoint(x: 420 + 240 * cos(t), y: 380 + 130 * sin(t * 1.7))); usleep(50_000) }
S
swiftc -o /tmp/pointer /tmp/pointer.swift
for arch in arm64 x64; do
  hdiutil attach "dist/Cursor-Pets-mac-$arch.dmg" -nobrowse -mountpoint "/tmp/m-$arch" >/dev/null
  rm -rf "/tmp/a-$arch"; mkdir "/tmp/a-$arch"; cp -R "/tmp/m-$arch/Cursor Pets.app" "/tmp/a-$arch/"; hdiutil detach "/tmp/m-$arch" >/dev/null
  app="/tmp/a-$arch/Cursor Pets.app"
  codesign --verify --deep --strict "$app"; codesign -dv "$app" 2>&1 | grep -E 'Signature|Identifier'
  echo "needs macOS $(plutil -extract LSMinimumSystemVersion raw "$app/Contents/Info.plist"), $(lipo -archs "$app/Contents/MacOS/Cursor Pets")"
  if [ "$arch" = x64 ] && ! arch -x86_64 /usr/bin/true 2>/dev/null; then echo "No Rosetta here: the Intel app was built but not opened"; continue; fi
  /tmp/pointer & "$app/Contents/MacOS/Cursor Pets" "--self-test=$PWD/check/$arch" & pid=$!
  sleep 7; screencapture -x "check/$arch-screen.png" || true
  for _ in $(seq 40); do kill -0 $pid 2>/dev/null || break; sleep 1; done
  if kill -0 $pid 2>/dev/null; then echo "The app did not finish"; kill $pid; exit 1; fi
  wait; node test/verify.mjs "check/$arch/result.json"
done
