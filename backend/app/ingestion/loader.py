
from pathlib import Path
from io import BytesIO

import fitz  # PyMuPDF
from docx import Document


# File formats supported by our document loader.
SUPPORTED_EXTENSIONS = {".pdf", ".txt", ".md", ".docx"}


def _extract_docx_text(file_bytes: bytes) -> str:
    """
    Extract text from DOCX paragraphs and tables.

    DOCX files do not provide reliable page numbers through
    python-docx, so we preserve document-level source information.
    """
    document = Document(BytesIO(file_bytes))
    content = []

    # Iterate through paragraphs and tables in their original order.
    from docx.oxml.text.paragraph import CT_P
    from docx.oxml.table import CT_Tbl
    from docx.text.paragraph import Paragraph
    from docx.table import Table

    for block in document.element.body.iterchildren():
        if isinstance(block, CT_P):
            paragraph = Paragraph(block, document)
            text = paragraph.text.strip()

            if text:
                content.append(text)

        elif isinstance(block, CT_Tbl):
            table = Table(block, document)

            for row in table.rows:
                cells = [
                    cell.text.strip().replace("\n", " ")
                    for cell in row.cells
                ]

                row_text = " | ".join(cell for cell in cells if cell)

                if row_text:
                    content.append(row_text)

    return "\n".join(content).strip()


def load_document(
    file_name: str,
    file_bytes: bytes,
    file_path: str | None = None
) -> list[dict]:
    """
    Extract text from PDF, TXT, Markdown or DOCX files.

    Args:
        file_name: Original document filename.
        file_bytes: Raw binary content of the document.
        file_path: Relative source path, if the document came
                   from a connected folder.

    Returns:
        A list of dictionaries containing extracted text
        and source metadata.
    """

    extension = Path(file_name).suffix.lower()

    if extension not in SUPPORTED_EXTENSIONS:
        raise ValueError(f"Unsupported file type: {extension}")

    # Preserve the original source path for future citations.
    source_path = file_path or file_name

    documents = []

    # PDF: extract text separately from each page.
    if extension == ".pdf":
        with fitz.open(stream=file_bytes, filetype="pdf") as pdf:
            for page_number, page in enumerate(pdf, start=1):
                text = page.get_text().strip()

                if text:
                    documents.append({
                        "text": text,
                        "file_name": Path(file_name).name,
                        "file_path": source_path,
                        "page": page_number
                    })

    # DOCX: extract paragraphs and tables.
    elif extension == ".docx":
        text = _extract_docx_text(file_bytes)

        if text:
            documents.append({
                "text": text,
                "file_name": Path(file_name).name,
                "file_path": source_path,
                "page": None
            })

    # TXT and Markdown: decode the file as UTF-8 text.
    else:
        text = file_bytes.decode("utf-8-sig").strip()

        if text:
            documents.append({
                "text": text,
                "file_name": Path(file_name).name,
                "file_path": source_path,
                "page": 1
            })

    if not documents:
        raise ValueError(f"No readable text found in {file_name}")

    return documents
