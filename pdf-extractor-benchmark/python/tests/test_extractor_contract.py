import pytest

from pdf_extractor_showcase.extractor import (
    ExtractionPermanentError,
    extract_pdf_bytes,
)


def test_invalid_pdf_is_permanent_error() -> None:
    with pytest.raises(ExtractionPermanentError):
        extract_pdf_bytes(b"not a pdf", allow_ocr=False)
