
from pathlib import Path
from tempfile import TemporaryDirectory

from app.ingestion.folder_scanner import scan_folder


def test_folder_scanner():
    with TemporaryDirectory() as temp_dir:

        root = Path(temp_dir)

        # Create sample folder structure.
        (root / "Resume").mkdir()
        (root / "Projects").mkdir()
        (root / "Projects" / "Notes").mkdir()

        # Create supported files.
        (root / "Resume" / "resume.pdf").write_text("PDF placeholder")
        (root / "Resume" / "profile.docx").write_text("DOCX placeholder")
        (root / "Projects" / "notes.md").write_text("Markdown notes")
        (root / "Projects" / "Notes" / "python.txt").write_text("Python notes")

        # Create an unsupported file.
        (root / "Projects" / "image.png").write_text("Image placeholder")

        # Scan the folder.
        discovered_files = scan_folder(str(root))

        print("\nDiscovered files:")

        for file_path in discovered_files:
            print(file_path.relative_to(root))

        # Verify the results.
        assert len(discovered_files) == 4

        extensions = {path.suffix.lower() for path in discovered_files}

        assert extensions == {".pdf", ".docx", ".md", ".txt"}

        print("\nAll folder scanner tests passed!")


if __name__ == "__main__":
    test_folder_scanner()
