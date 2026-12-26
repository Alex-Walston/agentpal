#!/bin/zsh
# Builds AgentPal.app next to this script. Needs only Apple's Command Line Tools.
set -e
cd "${0:A:h}"
A=build/AgentPal.app/Contents
rm -rf build; mkdir -p $A/MacOS $A/Helpers $A/Resources/web build/i.iconset
cp Info.plist $A/; cp web/* $A/Resources/web/
clang -O2 -Wall -mmacosx-version-min=14.0 -o $A/Helpers/agentpal-hook hook.c
swiftc -O -swift-version 5 -target arm64-apple-macosx14.0 -o $A/MacOS/AgentPal src/*.swift
$A/MacOS/AgentPal --icon "$PWD/build/icon.png"
for s in 16 32 128 256 512; do
  sips -z $s $s build/icon.png --out build/i.iconset/icon_${s}x$s.png >/dev/null
  sips -z $((s*2)) $((s*2)) build/icon.png --out build/i.iconset/icon_${s}x$s@2x.png >/dev/null
done
iconutil -c icns build/i.iconset -o $A/Resources/AppIcon.icns; rm -rf build/i.iconset
codesign --force -s - $A/Helpers/agentpal-hook; codesign --force -s - build/AgentPal.app
echo "Built $PWD/build/AgentPal.app"
