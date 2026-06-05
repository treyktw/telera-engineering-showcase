# PDF Extractor Benchmark

Side-by-side Python and Rust PDF extraction extracts.

The Python path uses:

- PyMuPDF for text.
- pdfplumber for tables.
- Optional Tesseract OCR fallback.

The Rust path uses:

- PDFium for text extraction and rendering.
- Optional Tesseract OCR fallback.
- A smaller output contract focused on text speed comparison.

## Benchmark

Add a sanitized PDF fixture:

```bash
cp /path/to/safe-sample.pdf fixtures/sample.pdf
```

Install Python dependencies:

```bash
cd python
python -m venv .venv
source .venv/bin/activate
pip install -e .
```

Run from the repository root:

```bash
pnpm bench:pdf
```

Or pass a PDF path directly:

```bash
pnpm bench:pdf -- /path/to/safe-sample.pdf
```

The Rust binary requires PDFium at runtime. If needed:

```bash
export PDFIUM_DYNAMIC_LIB_PATH=/path/to/pdfium
```
