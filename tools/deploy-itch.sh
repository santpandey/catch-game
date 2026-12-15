#!/bin/sh
# Build, zip and push Slip Catch to itch.io (abstash/slip-catch:html5).
# Auth: BUTLER_API_KEY env, or ~/.config/itch/api-key file, or `butler login` creds.
set -e
cd "$(dirname "$0")/.."
npm run package-itch
if [ -z "$BUTLER_API_KEY" ] && [ -f "$HOME/.config/itch/api-key" ]; then
  BUTLER_API_KEY=$(tr -d '[:space:]' < "$HOME/.config/itch/api-key")
  export BUTLER_API_KEY
fi
butler push slip-catch.zip abstash/slip-catch:html5
