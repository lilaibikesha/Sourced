#!/usr/bin/env bash
# Builds the zip(s) Chrome needs, in the repo root. No tests, no docs.
#
#   bash application-buddy-extension/package.sh          -> application-buddy-<version>.zip
#        (same as this folder: includes the localhost-only detection prototype)
#   bash application-buddy-extension/package.sh --store  -> application-buddy-<version>-store.zip
#        (for the Chrome Web Store: no content script, so no site access at all)
#
# Upload the -store zip to the Chrome Web Store, or unzip either one and use "Load unpacked".
set -euo pipefail
cd "$(dirname "$0")"
version=$(sed -n 's/.*"version": *"\([0-9.]*\)".*/\1/p' manifest.json | head -1)
common="background.js buddy-data.js buddy-core.js panel.html panel.css panel.js storage-shim.js icons"

if [[ "${1:-}" == "--store" ]]; then
  out="../application-buddy-$version-store.zip"
  tmp=$(mktemp -d)
  cp -R $common "$tmp/"
  # Same manifest minus "content_scripts" (needs node, which CI and most dev machines have)
  node -e '
    const fs = require("fs");
    const m = JSON.parse(fs.readFileSync("manifest.json", "utf8"));
    delete m.content_scripts;
    fs.writeFileSync(process.argv[1] + "/manifest.json", JSON.stringify(m, null, 2) + "\n");' "$tmp"
  rm -f "$out"
  (cd "$tmp" && zip -q -r - .) > "$out"
  rm -rf "$tmp"
else
  out="../application-buddy-$version.zip"
  rm -f "$out"
  zip -q -r "$out" manifest.json content.js detector.js $common
fi
echo "Built ${out#../} ($(du -h "$out" | cut -f1))"
