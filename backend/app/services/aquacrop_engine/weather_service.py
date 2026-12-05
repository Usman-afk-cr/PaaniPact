import json
import math
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path


class WeatherDataError(Exception):
    """Raised when weather data cannot be retrieved or validated."""


API_URL = "https://archive-api.open-meteo.com/v1/archive"
AQUACROP_VERSION = "7.3   : AquaCrop Version (July 2026)"


def _validate_date_range(start_date: str, end_date: str):
    try:
        start = date.fromisoformat(start_date)
        end = date.fromisoformat(end_date)
    except ValueError as exc:
        raise WeatherDataError("Dates must use YYYY-MM-DD format.") from exc

    if end < start:
        raise WeatherDataError("End date cannot be before start date.")

    if (end - start).days < 30:
        raise WeatherDataError("At least 31 days of weather data are required.")

    if (end - start).days > 730:
        raise WeatherDataError("A single simulation request cannot exceed 2 years.")

    return start, end


def fetch_weather(latitude: float, longitude: float,
                  start_date: str, end_date: str) -> dict:

    if not -90 <= latitude <= 90:
        raise WeatherDataError("Invalid latitude.")

    if not -180 <= longitude <= 180:
        raise WeatherDataError("Invalid longitude.")

    start, end = _validate_date_range(start_date, end_date)

    params = {
        "latitude": latitude,
        "longitude": longitude,
        "start_date": start.isoformat(),
        "end_date": end.isoformat(),
        "daily": (
            "temperature_2m_min,"
            "temperature_2m_max,"
            "precipitation_sum,"
            "et0_fao_evapotranspiration"
        ),
        "timezone": "Asia/Karachi",
        "temperature_unit": "celsius",
        "precipitation_unit": "mm",
    }

    url = API_URL + "?" + urllib.parse.urlencode(params)

    request = urllib.request.Request(
        url,
        headers={"User-Agent": "PaaniPact/1.0"}
    )

    try:
        with urllib.request.urlopen(request, timeout=45) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        error_body = exc.read().decode("utf-8", errors="replace")
        raise WeatherDataError(
            f"Could not retrieve historical weather: HTTP {exc.code}: {error_body}"
        ) from exc
    except Exception as exc:
        raise WeatherDataError(
            f"Could not retrieve historical weather: {exc}"
        ) from exc

    if "daily" not in payload:
        raise WeatherDataError("Weather API did not return daily records.")

    daily = payload["daily"]

    required = [
        "time",
        "temperature_2m_min",
        "temperature_2m_max",
        "precipitation_sum",
        "et0_fao_evapotranspiration",
    ]

    for key in required:
        if key not in daily or not isinstance(daily[key], list):
            raise WeatherDataError(f"Missing weather variable: {key}")

    count = len(daily["time"])

    if count != (end - start).days + 1:
        raise WeatherDataError(
            f"Expected {(end-start).days + 1} daily records, received {count}."
        )

    for key in required[1:]:
        if len(daily[key]) != count:
            raise WeatherDataError(f"Inconsistent record count: {key}")

    records = []

    for i in range(count):
        try:
            record_date = date.fromisoformat(daily["time"][i])
            tmin = float(daily["temperature_2m_min"][i])
            tmax = float(daily["temperature_2m_max"][i])
            rain = float(daily["precipitation_sum"][i])
            eto = float(daily["et0_fao_evapotranspiration"][i])
        except (TypeError, ValueError) as exc:
            raise WeatherDataError(
                f"Missing or invalid weather data on record {i + 1}."
            ) from exc

        expected_date = start + timedelta(days=i)

        if record_date != expected_date:
            raise WeatherDataError(
                f"Missing or out-of-order date: expected {expected_date}, "
                f"received {record_date}."
            )

        if not all(math.isfinite(v) for v in (tmin, tmax, rain, eto)):
            raise WeatherDataError(f"Non-finite weather value on {record_date}.")

        if tmin > tmax:
            raise WeatherDataError(f"Minimum temperature exceeds maximum on {record_date}.")

        if rain < 0 or eto < 0:
            raise WeatherDataError(f"Negative rainfall or ETo on {record_date}.")

        records.append({
            "date": record_date.isoformat(),
            "tmin": tmin,
            "tmax": tmax,
            "rain": rain,
            "eto": eto,
        })

    return {
        "latitude": payload.get("latitude"),
        "longitude": payload.get("longitude"),
        "elevation": payload.get("elevation"),
        "timezone": payload.get("timezone"),
        "start_date": start.isoformat(),
        "end_date": end.isoformat(),
        "record_count": len(records),
        "records": records,
    }


def write_aquacrop_weather(project_dir: str, weather: dict,
                           location_label: str = "Pakistan") -> dict:

    project = Path(project_dir).resolve()
    project.mkdir(parents=True, exist_ok=True)

    records = weather["records"]

    if not records:
        raise WeatherDataError("No weather records to write.")

    first_date = date.fromisoformat(records[0]["date"])

    prefix = "PaaniPactWeather"

    tnx_name = f"{prefix}.Tnx"
    eto_name = f"{prefix}.ETo"
    plu_name = f"{prefix}.PLU"
    cli_name = f"{prefix}.CLI"

    description = (
        f"PaaniPact historical weather - {location_label} - "
        f"{weather['start_date']} to {weather['end_date']}"
    )

    common_header = [
        description,
        "     1  : Daily records (1=daily, 2=10-daily and 3=monthly data)",
        f"{first_date.day:6d}  : First day of record",
        f"{first_date.month:6d}  : First month of record",
        f"{first_date.year:6d}  : First year of record",
        "",
    ]

    tnx_lines = common_header + [
        "  Tmin (C)   TMax (C)",
        "======================",
    ]

    eto_lines = common_header + [
        "  Average ETo (mm/day)",
        "=======================",
    ]

    plu_lines = common_header + [
        "  Total Rain (mm)",
        "=================",
    ]

    for item in records:
        tnx_lines.append(f"{item['tmin']:10.1f} {item['tmax']:10.1f}")
        eto_lines.append(f"{item['eto']:10.2f}")
        plu_lines.append(f"{item['rain']:10.2f}")

    (project / tnx_name).write_text(
        "\n".join(tnx_lines) + "\n", encoding="ascii"
    )
    (project / eto_name).write_text(
        "\n".join(eto_lines) + "\n", encoding="ascii"
    )
    (project / plu_name).write_text(
        "\n".join(plu_lines) + "\n", encoding="ascii"
    )

    cli_lines = [
        description,
        AQUACROP_VERSION,
        tnx_name,
        eto_name,
        plu_name,
        "MaunaLoa.CO2",
    ]

    (project / cli_name).write_text(
        "\n".join(cli_lines) + "\n", encoding="ascii"
    )

    metadata = {
        "source": "Open-Meteo Historical Weather API",
        "latitude": weather["latitude"],
        "longitude": weather["longitude"],
        "elevation": weather["elevation"],
        "timezone": weather["timezone"],
        "start_date": weather["start_date"],
        "end_date": weather["end_date"],
        "record_count": weather["record_count"],
        "retrieved_at_utc": datetime.now(timezone.utc).isoformat(),
        "files": [tnx_name, eto_name, plu_name, cli_name],
    }

    (project / "weather_metadata.json").write_text(
        json.dumps(metadata, indent=2),
        encoding="utf-8"
    )

    return metadata


def generate_weather_files(project_dir: str, latitude: float,
                           longitude: float, start_date: str,
                           end_date: str,
                           location_label: str = "Pakistan") -> dict:

    weather = fetch_weather(
        latitude, longitude, start_date, end_date
    )

    return write_aquacrop_weather(
        project_dir, weather, location_label
    )
