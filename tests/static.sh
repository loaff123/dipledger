#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir "$1"
cp .nojekyll index.html app.mjs worker.mjs charts.mjs main.css engine.mjs scenarios.mjs tres.csv k4.csv k6.csv k7.csv DATA.md LICENSE "$1/"
