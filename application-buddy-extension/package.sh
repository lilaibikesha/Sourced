#!/usr/bin/env bash
# Builds application-buddy-<version>.zip in the repo root: only the files Chrome needs
# (no tests, no docs). Upload this zip to the Chrome Web Store, or unzip it and use
# "Load unpacked".   Usage: bash application-buddy-extension/package.sh
set -euo pipefail
cd "$(dirname "$0")"
version=$(sed -n 's/.*"version": *"\([0-9.]*\)".*/\1/p' manifest.json | head -1)
out="../application-buddy-$version.zip"
rm -f "$out"
zip -q -r "$out" manifest.json background.js content.js detector.js buddy-data.js buddy-core.js \
  panel.html panel.css panel.js storage-shim.js icons
echo "Built ${out#../} ($(du -h "$out" | cut -f1))"
