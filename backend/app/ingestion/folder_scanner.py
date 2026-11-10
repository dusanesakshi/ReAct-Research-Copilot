import os
from pathlib import Path

SUPPORTED_EXTENSIONS = {
    ".pdf",
    ".docx",
    ".txt",
    ".md"
}

IGNORED_DIRECTORIES = {
    ".git",
    ".venv",
    "venv",
    "__pycache__",
    "node_modules",
    "$RECYCLE.BIN",
    "System Volume Information"
}

MAX_FILE_SIZE = 20 * 1024 * 1024


def scan_folder(folder_path: str) -> list[Path]:
    """
    Recursively discover supported documents in a folder.

    Returns:
        A list of valid document paths.
    """

    root = Path(folder_path).expanduser().resolve()

    if not root.exists():
        raise ValueError("The specified folder does not exist.")

    if not root.is_dir():
        raise ValueError("The specified path is not a directory.")

    discovered_files = []

    for current_folder, directories, filenames in os.walk(root):

        current_path = Path(current_folder)

        # Do not follow symbolic links.
        directories[:] = [
            directory
            for directory in directories
            if directory not in IGNORED_DIRECTORIES
            and not (current_path / directory).is_symlink()
            and not directory.startswith(".")
        ]

        for filename in filenames:
            file_path = current_path / filename

            if file_path.is_symlink():
                continue

            if file_path.suffix.lower() not in SUPPORTED_EXTENSIONS:
                continue

            if file_path.stat().st_size > MAX_FILE_SIZE:
                continue

            discovered_files.append(file_path)

    return discovered_files
