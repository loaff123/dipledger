#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
node cli.mjs
node tests/contracts.mjs
node tests/oracle.mjs
node tests/secondary.mjs
if [ "${FULL:-0}" = 1 ]; then
  node tests/bench.mjs
  node tests/stress.mjs
fi
if [ "${BROWSER_TESTS:-0}" = 1 ]; then node tests/browser.cjs; fi
