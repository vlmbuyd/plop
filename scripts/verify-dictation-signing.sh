#!/bin/bash
# Run after Developer ID signing. The host and its speech helper must share
# the same team, and both need stable identities across updates.
set -eu
app="${1:?Pass the path to plop.app}"
helper="$app/Contents/Resources/daru-dictation"
team=""
for binary in "$app" "$helper"; do
  codesign --verify --strict "$binary"
  details="$(codesign -dv --verbose=4 "$binary" 2>&1)"
  printf '%s\n' "$details" | grep -q '^Authority=Developer ID Application:'
  current="$(printf '%s\n' "$details" | sed -n 's/^TeamIdentifier=//p')"
  [[ "$current" =~ ^[A-Z0-9]{10}$ ]]
  if [[ "$binary" == "$app" ]]; then
    team="$current"
    expected=local.daru.desktop
  else
    test "$current" = "$team"
    expected=local.daru.desktop.dictation
  fi
  test "$(printf '%s\n' "$details" | sed -n 's/^Identifier=//p')" = "$expected"
  requirement="$(codesign -d -r- "$binary" 2>&1)"
  [[ "$requirement" == *"designated =>"* && "$requirement" != *"cdhash "* ]]
done
codesign -d --entitlements - "$app" | python3 -c 'import plistlib,sys; sys.exit(plistlib.load(sys.stdin.buffer).get("com.apple.security.device.audio-input") is not True)'
