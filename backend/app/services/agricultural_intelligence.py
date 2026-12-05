import json
from datetime import date, timedelta


SIMULATION_FRESHNESS_DAYS = 14


def _safe_float(value):
    try:
        result = float(value)
        if result != result or result in (float("inf"), float("-inf")):
            return None
        return result
    except (TypeError, ValueError):
        return None


def get_farmer_water_urgency(connection, farmer_id):
    """
    Returns a transparent urgency assessment from the farmer's
    latest completed AquaCrop simulation.

    Historical/stale simulations are never treated as current.
    Soil water in mm is not independently interpreted as stress,
    because field-capacity and wilting-point calibration is required.
    """

    row = connection.execute(
        __import__("sqlalchemy").text("""
            SELECT TOP 1
                SimulationID,
                CropProfileID,
                CropName,
                SimulationStartDate,
                SowingDate,
                SimulationEndDate,
                DailyIndicatorsJson,
                ModelMetadataJson,
                CompletedAt
            FROM dbo.CropSimulationRecords
            WHERE FarmerID = :farmer_id
              AND SimulationStatus = 'Completed'
            ORDER BY CompletedAt DESC, CreatedAt DESC
        """),
        {"farmer_id": farmer_id}
    ).mappings().first()

    neutral = {
        "urgency_score": 0.0,
        "priority_weight": 0.75,
        "data_status": "unavailable",
        "reason": "No completed crop simulation is available",
        "simulation_id": None,
        "crop_name": None,
        "indicator_date": None,
        "transpiration_ratio_percent": None,
        "crop_stage": None,
        "water_stress_percent": None,
    }

    if not row:
        return neutral

    try:
        payload = json.loads(row["DailyIndicatorsJson"] or "{}")
        records = payload.get("records", [])
    except (TypeError, ValueError):
        result = dict(neutral)
        result.update({
            "data_status": "invalid",
            "reason": "Stored daily simulation data is invalid",
            "simulation_id": row["SimulationID"],
            "crop_name": row["CropName"],
        })
        return result

    if not isinstance(records, list):
        records = []

    active_records = []

    for record in records:
        if not isinstance(record, dict):
            continue

        stage = _safe_float(record.get("crop_stage"))
        ratio = _safe_float(record.get("transpiration_ratio_percent"))
        record_date = record.get("date")

        if stage is None or stage <= 0:
            continue

        if ratio is None or not 0 <= ratio <= 100:
            continue

        try:
            parsed_date = date.fromisoformat(str(record_date))
        except (TypeError, ValueError):
            continue

        active_records.append(
            (parsed_date, stage, ratio)
        )

    if not active_records:
        result = dict(neutral)
        result.update({
            "data_status": "insufficient_indicators",
            "reason": "No valid active crop-stage transpiration indicators",
            "simulation_id": row["SimulationID"],
            "crop_name": row["CropName"],
        })
        return result

    indicator_date, stage, ratio = max(
        active_records,
        key=lambda item: item[0]
    )

    age_days = (date.today() - indicator_date).days

    if age_days < 0 or age_days > SIMULATION_FRESHNESS_DAYS:
        result = dict(neutral)
        result.update({
            "data_status": "stale",
            "reason": (
                f"Latest active crop indicator is {age_days} days old; "
                f"maximum accepted age is {SIMULATION_FRESHNESS_DAYS} days"
            ),
            "simulation_id": row["SimulationID"],
            "crop_name": row["CropName"],
            "indicator_date": indicator_date.isoformat(),
            "transpiration_ratio_percent": ratio,
            "crop_stage": int(stage),
        })
        return result

    # AquaCrop transpiration ratio: actual transpiration / potential
    # transpiration. Lower ratio indicates greater transpiration deficit.
    stress = max(0.0, min(100.0, 100.0 - ratio))

    # Crop development-stage weighting.
    stage_factor = {
        1: 0.90,
        2: 1.10,
        3: 1.15,
        4: 0.95,
    }.get(int(stage), 1.0)

    urgency = max(0.0, min(100.0, stress * stage_factor))

    # Keep a non-zero minimum weight so low-stress farmers are not
    # excluded from shared water allocation.
    weight = 0.75 + (urgency / 100.0) * 1.50

    return {
        "urgency_score": round(urgency, 2),
        "priority_weight": round(weight, 4),
        "data_status": "fresh",
        "reason": "Calculated from recent active-crop transpiration indicators",
        "simulation_id": row["SimulationID"],
        "crop_name": row["CropName"],
        "indicator_date": indicator_date.isoformat(),
        "transpiration_ratio_percent": round(ratio, 2),
        "crop_stage": int(stage),
        "water_stress_percent": round(stress, 2),
    }
