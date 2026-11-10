
from app.ingestion.loader import load_document


# Test 1: TXT file
print("\n--- Testing TXT ---")

file_name = "sample.txt"

file_content = """
Generative AI is transforming healthcare.
It can assist with medical research and patient support.
However, data privacy remains an important challenge.
"""

result = load_document(
    file_name,
    file_content.encode("utf-8")
)

for item in result:
    print("File:", item["file_name"])
    print("Page:", item["page"])
    print("Content:", item["text"])


# Test 2: DOCX file
print("\n--- Testing DOCX ---")

from docx import Document
from io import BytesIO

doc = Document()
doc.add_heading("Sample Resume", level=1)
doc.add_paragraph("Name: Sakshi")
doc.add_paragraph("Skills: Python, React, FastAPI")

# Add a table to verify table extraction too.
table = doc.add_table(rows=1, cols=2)
table.rows[0].cells[0].text = "Technology"
table.rows[0].cells[1].text = "Experience"

table.add_row().cells[0].text = "Python"
table.rows[1].cells[1].text = "2 years"

buffer = BytesIO()
doc.save(buffer)

docx_result = load_document(
    "sample_resume.docx",
    buffer.getvalue(),
    file_path="Resumes/sample_resume.docx"
)

for item in docx_result:
    print("File:", item["file_name"])
    print("Path:", item["file_path"])
    print("Page:", item["page"])
    print("Content:", item["text"])
