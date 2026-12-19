$env:EXPO_OFFLINE='1'
Set-Location (Split-Path -Parent $PSScriptRoot)
& ./node_modules/.bin/expo.cmd start --localhost --port 8097
exit $LASTEXITCODE
