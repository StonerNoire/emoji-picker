#!/bin/bash
# Signs a built app and puts it in a drag-to-Applications disk image. Mac only.
# Usage: scripts/dmg.sh "<path to Emoji Picker.app>" <output.dmg>
set -euo pipefail
app="$1"; dmg="$2"
codesign --force --deep --sign - "$app"
codesign --verify --deep --strict "$app"
stage="$(mktemp -d)"
ditto "$app" "$stage/Emoji Picker.app"
ln -s /Applications "$stage/Applications"
for try in 1 2 3; do   # hdiutil sometimes reports "Resource busy" on build machines
  if hdiutil create -volname "Emoji Picker" -srcfolder "$stage" -fs HFS+ -format UDZO -ov "$dmg"; then break; fi
  [ "$try" = 3 ] && exit 1
  sleep 5
done
hdiutil verify "$dmg"
