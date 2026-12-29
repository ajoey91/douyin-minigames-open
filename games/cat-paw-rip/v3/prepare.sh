#!/bin/sh
# 请在已获小站授权的环境中运行。只做本地准备和验证。
set -eu
cd "$(dirname "$0")"
cli=douyin-interact-bridge-cli
"$cli" version --json
tmp="$(mktemp -d)"
"$cli" template "$tmp/ref" --name 猫爪撕撕乐 --json
sdk=douyin-interact-bridge-sdk.js
test -s "$tmp/ref/$sdk"
cp "$tmp/ref/$sdk" mobile/
"$cli" check mobile --json
"$cli" pack mobile --out "$tmp/paw-mobile.zip" --json
test -s "$tmp/paw-mobile.zip"
echo "CLI ZIP $tmp/paw-mobile.zip"
"$cli" preview "$tmp/paw-mobile.zip" --scene feed --selftest-browser auto --json
"$cli" preview "$tmp/paw-mobile.zip" --scene detail --selftest-browser auto --json
