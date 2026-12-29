#!/bin/sh
# The .zip for the store: only what the extension uses.
set -e
cd "$(dirname "$0")"
version=$(sed -n 's/.*"version": "\(.*\)".*/\1/p' manifest.json)
rm -f "tobira-$version.zip"
python3 -m zipfile -c "tobira-$version.zip" manifest.json *.js *.html *.css _locales iconos LICENSE
echo "tobira-$version.zip"
