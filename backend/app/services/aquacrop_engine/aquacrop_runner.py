import os
import sys
import subprocess
from pathlib import Path


class AquaCropError(Exception):
    """Raised when AquaCrop execution fails."""


ENGINE_DIR = Path(__file__).resolve().parent
VENDOR_DIR = ENGINE_DIR / "vendor_src"


def run_project(project_dir: str) -> dict:
    project = Path(project_dir).resolve()

    if not project.is_dir():
        raise AquaCropError("Project directory does not exist.")

    if not VENDOR_DIR.is_dir():
        raise AquaCropError("AquaCrop Python source directory is missing.")

    list_file = project / "LIST" / "ListProjects.txt"

    if not list_file.is_file():
        raise AquaCropError("LIST/ListProjects.txt is missing.")

    command = [
        sys.executable,
        str(Path(__file__).resolve()),
        "--worker",
        str(VENDOR_DIR),
        str(project),
    ]

    try:
        completed = subprocess.run(
            command,
            cwd=str(project),
            capture_output=True,
            text=True,
            timeout=300,
        )
    except subprocess.TimeoutExpired:
        raise AquaCropError("AquaCrop simulation timed out.")

    output_report = project / "OUTP" / "ListProjectsLoaded.OUT"

    if completed.returncode != 0:
        raise AquaCropError(
            completed.stderr or completed.stdout or
            "AquaCrop process failed."
        )

    if output_report.exists():
        report = output_report.read_text(
            encoding="utf-8",
            errors="replace"
        )

        if "is NOT a project file" in report:
            raise AquaCropError(
                "AquaCrop rejected the project file. "
                "Check the PRO file format."
            )
    else:
        report = ""

    output_dir = project / "OUTP"

    result_files = [
        {
            "filename": file.name,
            "size_bytes": file.stat().st_size,
        }
        for file in output_dir.glob("*.OUT")
    ]

    crop_results = [
        item for item in result_files
        if item["filename"] not in (
            "AllDone.OUT",
            "ListProjectsLoaded.OUT",
        )
    ]

    if not crop_results:
        raise AquaCropError(
            "Engine finished without generating crop simulation outputs. "
            + report
        )

    return {
        "engine": "FAO AquaCrop 7.3",
        "project": project.name,
        "status": "completed",
        "output_files": crop_results,
        "engine_log": completed.stdout[-3000:],
    }


def _run_worker():
    vendor = Path(sys.argv[2]).resolve()
    project = Path(sys.argv[3]).resolve()
    project_path = str(project) + os.sep

    os.chdir(vendor)
    sys.path.insert(0, str(vendor))

    import modules._global as G
    import modules.startunit as S

    G.complete_path_dir = project_path
    S.complete_path_dir = project_path

    for module in list(sys.modules.values()):
        if module is not None and hasattr(
            module, "complete_path_dir"
        ):
            module.complete_path_dir = project_path

    print("Engine: FAO AquaCrop 7.3")
    print("Project:", project)
    print("Starting simulation...")

    S.StartTheProgram()

    print("AquaCrop execution finished.")


if __name__ == "__main__":
    if len(sys.argv) == 4 and sys.argv[1] == "--worker":
        try:
            _run_worker()
        except Exception:
            import traceback
            traceback.print_exc()
            sys.exit(1)
    else:
        print("This file is intended to be called through the PaaniPact API.")
