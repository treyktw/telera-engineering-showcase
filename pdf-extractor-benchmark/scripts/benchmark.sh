#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PDF_PATH="${1:-${ROOT_DIR}/fixtures/sample.pdf}"
RUNS="${RUNS:-5}"

if [[ ! -f "$PDF_PATH" ]]; then
  echo "Missing PDF fixture: $PDF_PATH" >&2
  echo "Add a sanitized local PDF or pass a path: pnpm bench:pdf -- /path/to/file.pdf" >&2
  exit 1
fi

echo "Benchmarking $PDF_PATH ($RUNS runs each)"
echo

pushd "${ROOT_DIR}/python" >/dev/null
for i in $(seq 1 "$RUNS"); do
  python -m pdf_extractor_showcase.cli "$PDF_PATH" --no-ocr
done
popd >/dev/null

echo

pushd "${ROOT_DIR}/rust/pdf-extractor" >/dev/null
cargo build --release >/dev/null
for i in $(seq 1 "$RUNS"); do
  cargo run --release --quiet -- "$PDF_PATH" --no-ocr
done
popd >/dev/null
