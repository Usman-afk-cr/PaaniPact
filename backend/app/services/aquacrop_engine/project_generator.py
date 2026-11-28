import json
import re
import shutil
import uuid
from datetime import date
from pathlib import Path


ENGINE_DIR = Path(__file__).resolve().parent
PROJECTS_DIR = ENGINE_DIR / "projects"
TEMPLATE_DIR = PROJECTS_DIR / "wheat_demo"
CROP_DATABASE = ENGINE_DIR / "crop_database"

PROJECT_FILE_NAME = "PaaniPactSimulation.PRO"
CALENDAR_FILE_NAME = "PaaniPact_User.CAL"
SOIL_FILE_NAME = "PaaniPact_User.SOL"
IRRIGATION_FILE_NAME = "PaaniPact_User.IRR"
MANAGEMENT_FILE_NAME = "PaaniPact_User.MAN"


class ProjectGenerationError(Exception):
    """Raised when a dynamic AquaCrop project cannot be generated."""


def _as_date(value):
    if isinstance(value, date):
        return value
    return date.fromisoformat(str(value))


def _aqua_crop_serial(value: date) -> int:
    """
    Convert Python date to AquaCrop's internal day number.
    Matches vendor_src/modules/_global.py -> DetermineDayNr().
    """
    elapsed_days = (
        0.0, 31.0, 59.25, 90.25,
        120.25, 151.25, 181.25, 212.25,
        243.25, 273.25, 304.25, 334.25,
    )

    return int(
        (value.year - 1901) * 365.25
        + elapsed_days[value.month - 1]
        + value.day
        + 0.05
    )

def _replace_leading_integer(line: str, value: int) -> str:
    updated, count = re.subn(
        r"^(\s*)-?\d+",
        lambda match: f"{match.group(1)}{value:>7}",
        line,
        count=1,
    )
    if count != 1:
        raise ProjectGenerationError(
            f"Could not update numeric value in project line: {line}"
        )
    return updated


def _resolve_file(directory: Path, requested_name: str, extension: str):
    if not requested_name or not re.fullmatch(
        r"[A-Za-z0-9_-]+", requested_name
    ):
        raise ProjectGenerationError("Invalid file selection.")

    candidates = {
        path.stem.casefold(): path
        for path in directory.glob(f"*{extension}")
        if path.is_file()
    }

    selected = candidates.get(requested_name.casefold())

    if selected is None:
        available = ", ".join(sorted(path.stem for path in candidates.values()))
        raise ProjectGenerationError(
            f"Unknown selection '{requested_name}'. Available: {available}"
        )

    return selected


def get_project_options() -> dict:
    if not TEMPLATE_DIR.is_dir():
        raise ProjectGenerationError("The wheat_demo template is missing.")

    crops = sorted(
        path.stem for path in CROP_DATABASE.glob("*.CRO")
    )

    soils = sorted(
        path.stem
        for path in TEMPLATE_DIR.glob("*.SOL")
        if path.is_file()
    )

    return {
        "engine": "FAO AquaCrop 7.3",
        "crops": crops,
        "soil_profiles": soils,
        "irrigation_template": "PaaniPact_Wheat",
        "management_template": "PaaniPact_Wheat",
        "note": (
            "Crop and soil are selectable. Irrigation and field-management "
            "settings currently use the validated wheat_demo templates."
        ),
    }


def _copy_template(project_dir: Path):
    def ignore_template_outputs(directory, names):
        if Path(directory).name.upper() == "OUTP":
            return [
                name for name in names
                if name.lower().endswith(".out")
            ]
        return []

    shutil.copytree(
        TEMPLATE_DIR,
        project_dir,
        ignore=ignore_template_outputs,
    )

    output_dir = project_dir / "OUTP"
    output_dir.mkdir(parents=True, exist_ok=True)

    # Never allow stale outputs to be mistaken for this simulation.
    for output_file in output_dir.glob("*.OUT"):
        output_file.unlink()


def _write_calendar(project_dir: Path, sowing_date: date):
    source = TEMPLATE_DIR / "PaaniPact_Wheat.CAL"

    if not source.is_file():
        raise ProjectGenerationError("Validated wheat calendar is missing.")

    lines = source.read_text(encoding="utf-8-sig").splitlines()

    lines[0] = f"Onset: {sowing_date.strftime('%d %B')}"

    day_number = sowing_date.timetuple().tm_yday
    updated = False

    for index, line in enumerate(lines):
        if "for the onset of the growing period" in line:
            lines[index] = _replace_leading_integer(line, day_number)
            updated = True
            break

    if not updated:
        raise ProjectGenerationError(
            "Could not locate the growing-period onset in the CAL template."
        )

    (project_dir / CALENDAR_FILE_NAME).write_text(
        "\n".join(lines) + "\n",
        encoding="ascii",
    )


def _write_project_file(
    project_dir: Path,
    simulation_start: date,
    sowing_date: date,
    simulation_end: date,
    crop_filename: str,
):
    source = TEMPLATE_DIR / "LIST" / "PaaniPactWheat.PRO"

    if not source.is_file():
        raise ProjectGenerationError("Validated wheat PRO template is missing.")

    lines = source.read_text(encoding="utf-8-sig").splitlines()

    if len(lines) < 7:
        raise ProjectGenerationError("The PRO template has an unexpected format.")

    lines[0] = "PaaniPact dynamic agricultural crop simulation."

    # Preserve AquaCrop's original layout and update only its date fields.
    lines[3] = _replace_leading_integer(
        lines[3], _aqua_crop_serial(simulation_start)
    )
    lines[4] = _replace_leading_integer(
        lines[4], _aqua_crop_serial(simulation_end)
    )
    lines[5] = _replace_leading_integer(
        lines[5], _aqua_crop_serial(sowing_date)
    )
    lines[6] = _replace_leading_integer(
        lines[6], _aqua_crop_serial(simulation_end)
    )

    project_text = "\n".join(lines) + "\n"

    replacements = {
        "Valenzano.CLI": "PaaniPactWeather.CLI",
        "Valenzano.Tnx": "PaaniPactWeather.Tnx",
        "Valenzano.ETo": "PaaniPactWeather.ETo",
        "Valenzano.PLU": "PaaniPactWeather.PLU",
        "PaaniPact_Wheat.CAL": CALENDAR_FILE_NAME,
        "Wheat.CRO": crop_filename,
        "PaaniPact_Wheat.IRR": IRRIGATION_FILE_NAME,
        "PaaniPact_Wheat.MAN": MANAGEMENT_FILE_NAME,
        "PaaniPact_Wheat.SOL": SOIL_FILE_NAME,
    }

    for old_value, new_value in replacements.items():
        if old_value not in project_text:
            raise ProjectGenerationError(
                f"Expected reference '{old_value}' was not found in PRO template."
            )
        project_text = project_text.replace(old_value, new_value)

    list_dir = project_dir / "LIST"
    list_dir.mkdir(parents=True, exist_ok=True)

    (list_dir / PROJECT_FILE_NAME).write_text(
        project_text,
        encoding="ascii",
    )

    (list_dir / "ListProjects.txt").write_text(
        PROJECT_FILE_NAME + "\n",
        encoding="ascii",
    )


def create_dynamic_project(request) -> dict:
    """
    Create a fresh AquaCrop project from farmer inputs.

    Expected request attributes:
      crop, soil_profile, latitude, longitude,
      simulation_start_date, sowing_date, simulation_end_date,
      location_label
    """
    project_dir = None

    try:
        if not TEMPLATE_DIR.is_dir():
            raise ProjectGenerationError("The wheat_demo template is missing.")

        if not CROP_DATABASE.is_dir():
            raise ProjectGenerationError("The crop database is missing.")

        simulation_start = _as_date(request.simulation_start_date)
        sowing_date = _as_date(request.sowing_date)
        simulation_end = _as_date(request.simulation_end_date)

        if simulation_start > sowing_date:
            raise ProjectGenerationError(
                "Simulation start date cannot be after the sowing date."
            )

        if sowing_date > simulation_end:
            raise ProjectGenerationError(
                "Sowing date cannot be after the simulation end date."
            )

        if (simulation_end - simulation_start).days < 30:
            raise ProjectGenerationError(
                "At least 31 days of simulation weather are required."
            )

        if (simulation_end - simulation_start).days > 730:
            raise ProjectGenerationError(
                "A simulation cannot exceed 2 years."
            )

        crop_file = _resolve_file(
            CROP_DATABASE, request.crop, ".CRO"
        )

        soil_file = _resolve_file(
            TEMPLATE_DIR, request.soil_profile, ".SOL"
        )

        project_id = f"paanicrop_{uuid.uuid4().hex[:12]}"
        project_dir = PROJECTS_DIR / project_id

        _copy_template(project_dir)

        # Copy selected crop and soil under stable project-local names.
        shutil.copy2(crop_file, project_dir / crop_file.name)
        shutil.copy2(soil_file, project_dir / SOIL_FILE_NAME)

        # Preserve the known-good irrigation and management formats.
        shutil.copy2(
            TEMPLATE_DIR / "PaaniPact_Wheat.IRR",
            project_dir / IRRIGATION_FILE_NAME,
        )
        shutil.copy2(
            TEMPLATE_DIR / "PaaniPact_Wheat.MAN",
            project_dir / MANAGEMENT_FILE_NAME,
        )

        _write_calendar(project_dir, sowing_date)

        _write_project_file(
            project_dir,
            simulation_start,
            sowing_date,
            simulation_end,
            crop_file.name,
        )

        from app.services.aquacrop_engine.weather_service import (
            generate_weather_files,
        )

        weather_metadata = generate_weather_files(
            project_dir=str(project_dir),
            latitude=float(request.latitude),
            longitude=float(request.longitude),
            start_date=simulation_start.isoformat(),
            end_date=simulation_end.isoformat(),
            location_label=request.location_label,
        )

        metadata = {
            "project_id": project_id,
            "engine": "FAO AquaCrop 7.3",
            "crop": crop_file.stem,
            "crop_file": crop_file.name,
            "soil_profile": soil_file.stem,
            "soil_file": SOIL_FILE_NAME,
            "irrigation_template": "PaaniPact_Wheat",
            "management_template": "PaaniPact_Wheat",
            "latitude": float(request.latitude),
            "longitude": float(request.longitude),
            "location_label": request.location_label,
            "simulation_start_date": simulation_start.isoformat(),
            "sowing_date": sowing_date.isoformat(),
            "simulation_end_date": simulation_end.isoformat(),
            "sowing_day_of_year": sowing_date.timetuple().tm_yday,
            "weather": weather_metadata,
        }

        (project_dir / "simulation_metadata.json").write_text(
            json.dumps(metadata, indent=2),
            encoding="utf-8",
        )

        return {
            "project_id": project_id,
            "project_dir": str(project_dir),
            "metadata": metadata,
        }

    except Exception:
        # Do not leave partially generated projects behind.
        if project_dir is not None and project_dir.exists():
            shutil.rmtree(project_dir, ignore_errors=True)
        raise
