
from pathlib import Path
from datetime import date


class AquaCropOutputError(Exception):
    """Raised when AquaCrop output cannot be parsed."""


UNITS = {
    "Rain": "mm",
    "ETo": "mm",
    "GD": "degC.day",
    "CO2": "ppm",
    "Irri": "mm",
    "Infilt": "mm",
    "Runoff": "mm",
    "Drain": "mm",
    "Upflow": "mm",
    "E": "mm",
    "E/Ex": "%",
    "Tr": "mm",
    "TrW": "mm",
    "Tr/Trx": "%",
    "SaltIn": "ton/ha",
    "SaltOut": "ton/ha",
    "SaltUp": "ton/ha",
    "SaltProf": "ton/ha",
    "Cycle": "days",
    "SaltStr": "%",
    "FertStr": "%",
    "WeedStr": "%",
    "TempStr": "%",
    "ExpStr": "%",
    "StoStr": "%",
    "BioMass": "ton/ha",
    "Brelative": "%",
    "HI": "%",
    "Y(dry)": "ton/ha",
    "Y(fresh)": "ton/ha",
    "WPet": "kg/m3",
    "Bin": "ton/ha",
    "Bout": "ton/ha",
}


def _to_number(value):
    """Convert an output token into int or float when possible."""
    try:
        number = float(value)

        if number.is_integer():
            return int(number)

        return number

    except (ValueError, TypeError):
        return value


def _find_output_file(output_dir: Path, pattern: str) -> Path:
    """Find the latest matching AquaCrop output file."""

    if not output_dir.is_dir():
        raise AquaCropOutputError(
            "AquaCrop OUTP directory does not exist."
        )

    files = list(output_dir.glob(pattern))

    if not files:
        raise AquaCropOutputError(
            f"No output file found matching {pattern}."
        )

    return max(files, key=lambda file: file.stat().st_mtime)


def _read_output_lines(output_file: Path) -> list:
    try:
        return output_file.read_text(
            encoding="utf-8",
            errors="replace"
        ).splitlines()

    except OSError as exc:
        raise AquaCropOutputError(
            f"Unable to read AquaCrop output: {exc}"
        ) from exc


def _unique_headers(headers: list) -> list:
    """Preserve duplicate AquaCrop columns using numbered suffixes."""

    counts = {}
    unique = []

    for header in headers:
        counts[header] = counts.get(header, 0) + 1

        if counts[header] == 1:
            unique.append(header)
        else:
            unique.append(f"{header}__{counts[header]}")

    return unique


def parse_seasonal_output(project_dir: str) -> dict:
    """Parse AquaCrop seasonal summary output."""

    project = Path(project_dir).resolve()
    output_dir = project / "OUTP"

    output_file = _find_output_file(
        output_dir,
        "*season.OUT"
    )

    lines = _read_output_lines(output_file)

    header = None
    data = None

    for line in lines:
        stripped = line.strip()

        if stripped.startswith("RunNr"):
            header = stripped.split()

        if stripped.startswith("Tot("):
            data = stripped.split()
            break

    if not header or not data:
        raise AquaCropOutputError(
            "Seasonal output does not contain a valid header "
            "and Tot() result row."
        )

    project_filename = None

    if len(data) == len(header) + 1:
        project_filename = data.pop()

    if len(data) != len(header):
        raise AquaCropOutputError(
            "Seasonal output columns do not match. "
            f"Expected {len(header)}, received {len(data)}."
        )

    results = {
        key: _to_number(value)
        for key, value in zip(header, data)
    }

    units = {
        key: UNITS[key]
        for key in results
        if key in UNITS
    }

    metrics = {
        "rainfall_mm": results.get("Rain"),
        "reference_et_mm": results.get("ETo"),
        "irrigation_mm": results.get("Irri"),
        "infiltration_mm": results.get("Infilt"),
        "runoff_mm": results.get("Runoff"),
        "drainage_mm": results.get("Drain"),
        "crop_transpiration_mm": results.get("Tr"),
        "transpiration_ratio_percent": results.get("Tr/Trx"),
        "biomass_ton_per_ha": results.get("BioMass"),
        "dry_yield_ton_per_ha": results.get("Y(dry)"),
        "fresh_yield_ton_per_ha": results.get("Y(fresh)"),
        "water_productivity_kg_per_m3": results.get("WPet"),
        "temperature_stress_percent": results.get("TempStr"),
        "salinity_stress_percent": results.get("SaltStr"),
        "fertility_stress_percent": results.get("FertStr"),
        "weed_stress_percent": results.get("WeedStr"),
        "growing_days": results.get("Cycle"),
        "harvest_index_percent": results.get("HI"),
    }

    return {
        "output_file": output_file.name,
        "project_file": project_filename,
        "run_number": results.get("RunNr"),
        "seasonal_metrics": metrics,
        "raw_results": results,
        "units": units,
    }


def parse_daily_output(project_dir: str) -> dict:
    """
    Parse AquaCrop daily output.

    Preserves all daily columns and adds useful
    PaaniPact-friendly fields.
    """

    project = Path(project_dir).resolve()
    output_dir = project / "OUTP"

    output_file = _find_output_file(
        output_dir,
        "*day.OUT"
    )

    lines = _read_output_lines(output_file)

    header = None
    records = []

    for line in lines:
        stripped = line.strip()

        if not stripped:
            continue

        tokens = stripped.split()

        # Identify the daily results header.
        if (
            len(tokens) > 5
            and tokens[:5] == [
                "Day", "Month", "Year", "DAP", "Stage"
            ]
        ):
            header = _unique_headers(tokens)
            continue

        if header is None:
            continue

        # Ignore the units row.
        if tokens[0] in ("mm", "m"):
            continue

        # Daily data rows must match the header length.
        if len(tokens) != len(header):
            continue

        raw = {
            key: _to_number(value)
            for key, value in zip(header, tokens)
        }

        try:
            day = int(raw["Day"])
            month = int(raw["Month"])
            year = int(raw["Year"])

            date_value = date(
                year, month, day
            ).isoformat()

        except (ValueError, TypeError, KeyError):
            continue

        # Detect the soil-water-content column dynamically.
        # Example: WC(1.50), WC(1.00), etc.
        wc_header = next(
            (
                key for key in header
                if key.startswith("WC(") and "__" not in key
            ),
            None
        )

        soil_water_content = (
            raw.get(wc_header) if wc_header else None
        )

        actual_transpiration = raw.get("Tr")
        potential_transpiration = raw.get("Trx")

        # AquaCrop may report 100 when both values are zero.
        # That is not a meaningful transpiration ratio.
        transpiration_ratio = raw.get("Tr/Trx")

        if (
            not isinstance(potential_transpiration, (int, float))
            or potential_transpiration <= 0
        ):
            transpiration_ratio = None

        record = {
            "date": date_value,
            "dap": raw.get("DAP"),
            "crop_stage": raw.get("Stage"),

            # Correct general name: this is the soil profile
            # water content column reported by AquaCrop.
            "soil_profile_water_content_mm": soil_water_content,

            # Retained for backward compatibility.
            "root_zone_water_content_mm": soil_water_content,

            "rainfall_mm": raw.get("Rain"),
            "irrigation_mm": raw.get("Irri"),
            "infiltration_mm": raw.get("Infilt"),
            "runoff_mm": raw.get("RO"),
            "drainage_mm": raw.get("Drain"),

            "transpiration_ratio_percent": transpiration_ratio,

            "actual_transpiration_mm": actual_transpiration,
            "potential_transpiration_mm": potential_transpiration,

            "crop_canopy_percent": raw.get("CC"),

            # Retained for compatibility. Verify StTr's exact
            # interpretation before using it in FairTurn scoring.
            "crop_stress_percent": raw.get("StTr"),
            "transpiration_water_stress_raw": raw.get("StTr"),

            "biomass_ton_per_ha": raw.get("Biomass"),

            "raw_results": raw,
        }

        records.append(record)

    if not header:
        raise AquaCropOutputError(
            "Daily output header was not found."
        )

    if not records:
        raise AquaCropOutputError(
            "Daily output contains no valid daily records."
        )

    return {
        "output_file": output_file.name,
        "record_count": len(records),
        "first_date": records[0]["date"],
        "last_date": records[-1]["date"],
        "records": records,
    }
