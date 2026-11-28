import json
import shutil
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from starlette.concurrency import run_in_threadpool

from app.database import engine
from app.security import get_current_user

from app.schemas_crop import (
    FarmerCropProfileCreate,
    FarmerCropProfileUpdate,
)
from app.schemas_aquacrop import AquaCropSimulationRequest

from app.services.aquacrop_engine.project_generator import (
    create_dynamic_project,
    ProjectGenerationError,
)
from app.services.aquacrop_engine.aquacrop_runner import (
    run_project,
    AquaCropError,
)
from app.services.aquacrop_engine.output_parser import (
    parse_seasonal_output,
    parse_daily_output,
    AquaCropOutputError,
)
from app.services.aquacrop_engine.weather_service import (
    WeatherDataError,
)


router = APIRouter(
    prefix="/crop-profiles",
    tags=["Farmer Crop Profiles"]
)


def require_farmer(user):
    if user["role"] != "Farmer":
        raise HTTPException(
            status_code=403,
            detail="Only farmers can manage crop profiles"
        )


def json_dump(data):
    return json.dumps(
        data,
        default=str,
        allow_nan=False,
        separators=(",", ":")
    )


def calculate_field_metrics(seasonal_metrics, field_area_ha):
    """
    AquaCrop yield and biomass are per hectare.
    Convert them to whole-field totals.
    1 mm water over 1 hectare = 10 cubic metres.
    """
    area = float(field_area_ha)

    def number(value):
        if isinstance(value, (int, float)) and not isinstance(value, bool):
            return float(value)
        return None

    dry_yield = number(seasonal_metrics.get("dry_yield_ton_per_ha"))
    fresh_yield = number(seasonal_metrics.get("fresh_yield_ton_per_ha"))
    biomass = number(seasonal_metrics.get("biomass_ton_per_ha"))
    irrigation = number(seasonal_metrics.get("irrigation_mm"))
    rainfall = number(seasonal_metrics.get("rainfall_mm"))
    transpiration = number(seasonal_metrics.get("crop_transpiration_mm"))

    return {
        "field_area_ha": area,

        "total_dry_yield_ton": (
            round(dry_yield * area, 3)
            if dry_yield is not None else None
        ),
        "total_fresh_yield_ton": (
            round(fresh_yield * area, 3)
            if fresh_yield is not None else None
        ),
        "total_biomass_ton": (
            round(biomass * area, 3)
            if biomass is not None else None
        ),

        "total_irrigation_water_m3": (
            round(irrigation * area * 10, 3)
            if irrigation is not None else None
        ),
        "total_rainfall_water_m3": (
            round(rainfall * area * 10, 3)
            if rainfall is not None else None
        ),
        "total_crop_transpiration_water_m3": (
            round(transpiration * area * 10, 3)
            if transpiration is not None else None
        ),

        "conversion_notes": {
            "yield_and_biomass": "Per-hectare value multiplied by field area",
            "water_volume": "Water depth in mm multiplied by field area in ha and 10",
        }
    }


def get_owned_profile(profile_id, farmer_id):
    with engine.connect() as connection:
        row = connection.execute(
            text("""
                SELECT
                    CropProfileID,
                    FarmerID,
                    CropName,
                    SoilProfile,
                    FieldAreaHa,
                    Latitude,
                    Longitude,
                    LocationLabel,
                    SowingDate,
                    SimulationStartDate,
                    SimulationEndDate
                FROM dbo.FarmerCropProfiles
                WHERE
                    CropProfileID = :profile_id
                    AND FarmerID = :farmer_id
                    AND IsActive = 1
            """),
            {
                "profile_id": profile_id,
                "farmer_id": farmer_id
            }
        ).mappings().first()

    return dict(row) if row else None


def update_simulation_status(
    simulation_id,
    status,
    seasonal_json=None,
    daily_json=None,
    metadata_json=None,
    error_message=None,
):
    with engine.begin() as connection:
        connection.execute(
            text("""
                UPDATE dbo.CropSimulationRecords
                SET
                    SimulationStatus = :status,
                    SeasonalMetricsJson = COALESCE(
                        :seasonal_json, SeasonalMetricsJson
                    ),
                    DailyIndicatorsJson = COALESCE(
                        :daily_json, DailyIndicatorsJson
                    ),
                    ModelMetadataJson = COALESCE(
                        :metadata_json, ModelMetadataJson
                    ),
                    ErrorMessage = :error_message,
                    CompletedAt = CASE
                        WHEN :status IN ('Completed', 'Failed')
                        THEN SYSUTCDATETIME()
                        ELSE CompletedAt
                    END
                WHERE SimulationID = :simulation_id
            """),
            {
                "simulation_id": simulation_id,
                "status": status,
                "seasonal_json": seasonal_json,
                "daily_json": daily_json,
                "metadata_json": metadata_json,
                "error_message": error_message,
            }
        )


# =========================================
# 1. CREATE CROP PROFILE
# =========================================

@router.post("/", status_code=201)
def create_crop_profile(
    data: FarmerCropProfileCreate,
    user=Depends(get_current_user)
):
    require_farmer(user)

    with engine.begin() as connection:
        profile_id = connection.execute(
            text("""
                INSERT INTO dbo.FarmerCropProfiles
                (
                    FarmerID,
                    CropName,
                    SoilProfile,
                    FieldAreaHa,
                    Latitude,
                    Longitude,
                    LocationLabel,
                    SowingDate,
                    SimulationStartDate,
                    SimulationEndDate
                )
                OUTPUT INSERTED.CropProfileID
                VALUES
                (
                    :farmer_id,
                    :crop_name,
                    :soil_profile,
                    :field_area,
                    :latitude,
                    :longitude,
                    :location_label,
                    :sowing_date,
                    :simulation_start,
                    :simulation_end
                )
            """),
            {
                "farmer_id": user["user_id"],
                "crop_name": data.crop_name,
                "soil_profile": data.soil_profile,
                "field_area": data.field_area_ha,
                "latitude": data.latitude,
                "longitude": data.longitude,
                "location_label": data.location_label.strip(),
                "sowing_date": data.sowing_date,
                "simulation_start": data.simulation_start_date,
                "simulation_end": data.simulation_end_date,
            }
        ).scalar_one()

    return {
        "message": "Crop profile created successfully",
        "crop_profile_id": profile_id
    }


# =========================================
# 2. GET FARMER'S ACTIVE PROFILES
# =========================================

@router.get("/my")
def get_my_crop_profiles(user=Depends(get_current_user)):
    require_farmer(user)

    with engine.connect() as connection:
        rows = connection.execute(
            text("""
                SELECT
                    CropProfileID,
                    CropName,
                    SoilProfile,
                    FieldAreaHa,
                    Latitude,
                    Longitude,
                    LocationLabel,
                    SowingDate,
                    SimulationStartDate,
                    SimulationEndDate,
                    CreatedAt,
                    UpdatedAt
                FROM dbo.FarmerCropProfiles
                WHERE FarmerID = :farmer_id AND IsActive = 1
                ORDER BY CreatedAt DESC
            """),
            {"farmer_id": user["user_id"]}
        ).mappings().all()

    return {
        "count": len(rows),
        "profiles": [dict(row) for row in rows]
    }


# =========================================
# 3. RUN SIMULATION FROM SAVED PROFILE
# =========================================

@router.post("/{profile_id}/simulate", status_code=201)
async def simulate_farmer_crop_profile(
    profile_id: int,
    user=Depends(get_current_user)
):
    require_farmer(user)

    profile = get_owned_profile(
        profile_id,
        user["user_id"]
    )

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Active crop profile not found"
        )

    # Construct the existing AquaCrop request from saved profile.
    simulation_request = AquaCropSimulationRequest(
        crop=profile["CropName"],
        soil_profile=profile["SoilProfile"],
        latitude=float(profile["Latitude"]),
        longitude=float(profile["Longitude"]),
        location_label=profile["LocationLabel"],
        sowing_date=profile["SowingDate"],
        simulation_start_date=profile["SimulationStartDate"],
        simulation_end_date=profile["SimulationEndDate"],
    )

    project_data = None
    simulation_id = None

    try:
        # 1. Generate a new isolated AquaCrop project.
        project_data = await run_in_threadpool(
            create_dynamic_project,
            simulation_request
        )

        project_id = project_data["project_id"]
        project_dir = project_data["project_dir"]

        # 2. Create a persistent Running record.
        with engine.begin() as connection:
            simulation_id = connection.execute(
                text("""
                    INSERT INTO dbo.CropSimulationRecords
                    (
                        CropProfileID,
                        FarmerID,
                        ProjectID,
                        SimulationStatus,
                        CropName,
                        SoilProfile,
                        FieldAreaHa,
                        SimulationStartDate,
                        SowingDate,
                        SimulationEndDate,
                        WeatherSource
                    )
                    OUTPUT INSERTED.SimulationID
                    VALUES
                    (
                        :profile_id,
                        :farmer_id,
                        :project_id,
                        'Running',
                        :crop_name,
                        :soil_profile,
                        :field_area,
                        :simulation_start,
                        :sowing_date,
                        :simulation_end,
                        :weather_source
                    )
                """),
                {
                    "profile_id": profile_id,
                    "farmer_id": user["user_id"],
                    "project_id": project_id,
                    "crop_name": profile["CropName"],
                    "soil_profile": profile["SoilProfile"],
                    "field_area": profile["FieldAreaHa"],
                    "simulation_start": profile["SimulationStartDate"],
                    "sowing_date": profile["SowingDate"],
                    "simulation_end": profile["SimulationEndDate"],
                    "weather_source": project_data["metadata"]["weather"]["source"],
                }
            ).scalar_one()

        # 3. Run AquaCrop.
        engine_result = await run_in_threadpool(
            run_project,
            project_dir
        )

        # 4. Parse seasonal and daily outputs.
        seasonal_result = await run_in_threadpool(
            parse_seasonal_output,
            project_dir
        )

        daily_result = await run_in_threadpool(
            parse_daily_output,
            project_dir
        )

        seasonal_metrics = seasonal_result["seasonal_metrics"]

        field_metrics = calculate_field_metrics(
            seasonal_metrics,
            profile["FieldAreaHa"]
        )

        # Keep the full daily records, including raw AquaCrop columns.
        # These are useful for later FairTurn calculations.
        daily_payload = {
            "record_count": daily_result["record_count"],
            "first_date": daily_result["first_date"],
            "last_date": daily_result["last_date"],
            "records": daily_result["records"],
        }

        metadata = {
            "engine": engine_result["engine"],
            "engine_status": engine_result["status"],
            "project_id": project_id,
            "crop_profile_id": profile_id,
            "crop": profile["CropName"],
            "soil_profile": profile["SoilProfile"],
            "field_area_ha": float(profile["FieldAreaHa"]),
            "weather": project_data["metadata"]["weather"],
            "simulation": {
                "start_date": profile["SimulationStartDate"].isoformat(),
                "sowing_date": profile["SowingDate"].isoformat(),
                "end_date": profile["SimulationEndDate"].isoformat(),
            },
            "field_metrics": field_metrics,
            "output_files": engine_result["output_files"],
            "interpretation": (
                "Model-generated estimates using historical weather "
                "reanalysis. These are not field-measured or guaranteed yields."
            ),
        }

        # 5. Persist completed results.
        update_simulation_status(
            simulation_id=simulation_id,
            status="Completed",
            seasonal_json=json_dump({
                "per_hectare": seasonal_metrics,
                "field_totals": field_metrics,
                "raw_results": seasonal_result["raw_results"],
                "units": seasonal_result["units"],
            }),
            daily_json=json_dump(daily_payload),
            metadata_json=json_dump(metadata),
            error_message=None,
        )

        return {
            "message": "Crop simulation completed and saved successfully",
            "simulation_id": simulation_id,
            "crop_profile_id": profile_id,
            "project_id": project_id,
            "status": "Completed",
            "seasonal_results": seasonal_metrics,
            "field_results": field_metrics,
            "daily_summary": {
                "record_count": daily_result["record_count"],
                "first_date": daily_result["first_date"],
                "last_date": daily_result["last_date"],
            },
            "weather": project_data["metadata"]["weather"],
            "interpretation": metadata["interpretation"],
        }

    except ProjectGenerationError as exc:
        detail = f"Project generation failed: {exc}"
        status_code = 400

    except WeatherDataError as exc:
        detail = f"Weather data error: {exc}"
        status_code = 502

    except AquaCropError as exc:
        detail = f"AquaCrop execution failed: {exc}"
        status_code = 400

    except AquaCropOutputError as exc:
        detail = f"AquaCrop output parsing failed: {exc}"
        status_code = 500

    except Exception as exc:
        detail = f"Unexpected simulation error: {exc}"
        status_code = 500

    # Mark a persisted simulation as failed if one was created.
    if simulation_id is not None:
        try:
            update_simulation_status(
                simulation_id=simulation_id,
                status="Failed",
                error_message=detail[:4000],
            )
        except Exception:
            pass

    # Remove the generated project after failure.
    if project_data:
        try:
            shutil.rmtree(
                project_data["project_dir"],
                ignore_errors=True
            )
        except Exception:
            pass

    raise HTTPException(
        status_code=status_code,
        detail=detail
    )


# =========================================
# 4. GET SIMULATION HISTORY FOR A PROFILE
# =========================================

@router.get("/{profile_id}/simulations")
def get_profile_simulation_history(
    profile_id: int,
    user=Depends(get_current_user)
):
    require_farmer(user)

    profile = get_owned_profile(
        profile_id,
        user["user_id"]
    )

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Active crop profile not found"
        )

    with engine.connect() as connection:
        rows = connection.execute(
            text("""
                SELECT
                    SimulationID,
                    CropProfileID,
                    ProjectID,
                    SimulationStatus,
                    CropName,
                    SoilProfile,
                    FieldAreaHa,
                    SimulationStartDate,
                    SowingDate,
                    SimulationEndDate,
                    WeatherSource,
                    ErrorMessage,
                    CreatedAt,
                    CompletedAt
                FROM dbo.CropSimulationRecords
                WHERE
                    CropProfileID = :profile_id
                    AND FarmerID = :farmer_id
                ORDER BY CreatedAt DESC
            """),
            {
                "profile_id": profile_id,
                "farmer_id": user["user_id"]
            }
        ).mappings().all()

    return {
        "crop_profile_id": profile_id,
        "count": len(rows),
        "simulations": [dict(row) for row in rows]
    }


# =========================================
# 5. GET ONE SIMULATION WITH RESULTS
# =========================================

@router.get("/simulations/{simulation_id}")
def get_simulation_details(
    simulation_id: int,
    user=Depends(get_current_user)
):
    require_farmer(user)

    with engine.connect() as connection:
        row = connection.execute(
            text("""
                SELECT
                    SimulationID,
                    CropProfileID,
                    ProjectID,
                    SimulationStatus,
                    CropName,
                    SoilProfile,
                    FieldAreaHa,
                    SimulationStartDate,
                    SowingDate,
                    SimulationEndDate,
                    WeatherSource,
                    SeasonalMetricsJson,
                    DailyIndicatorsJson,
                    ModelMetadataJson,
                    ErrorMessage,
                    CreatedAt,
                    CompletedAt
                FROM dbo.CropSimulationRecords
                WHERE
                    SimulationID = :simulation_id
                    AND FarmerID = :farmer_id
            """),
            {
                "simulation_id": simulation_id,
                "farmer_id": user["user_id"]
            }
        ).mappings().first()

    if not row:
        raise HTTPException(
            status_code=404,
            detail="Simulation not found"
        )

    result = dict(row)

    for column, output_key in (
        ("SeasonalMetricsJson", "seasonal_results"),
        ("DailyIndicatorsJson", "daily_results"),
        ("ModelMetadataJson", "model_metadata"),
    ):
        raw_json = result.pop(column)

        try:
            result[output_key] = (
                json.loads(raw_json)
                if raw_json else None
            )
        except (TypeError, ValueError):
            result[output_key] = None

    return result


# =========================================
# 6. GET ONE CROP PROFILE
# =========================================

@router.get("/{profile_id}")
def get_crop_profile(
    profile_id: int,
    user=Depends(get_current_user)
):
    require_farmer(user)

    profile = get_owned_profile(
        profile_id,
        user["user_id"]
    )

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Active crop profile not found"
        )

    return profile


# =========================================
# 7. UPDATE CROP PROFILE
# =========================================

@router.put("/{profile_id}")
def update_crop_profile(
    profile_id: int,
    data: FarmerCropProfileUpdate,
    user=Depends(get_current_user)
):
    require_farmer(user)

    with engine.begin() as connection:
        result = connection.execute(
            text("""
                UPDATE dbo.FarmerCropProfiles
                SET
                    CropName = :crop_name,
                    SoilProfile = :soil_profile,
                    FieldAreaHa = :field_area,
                    Latitude = :latitude,
                    Longitude = :longitude,
                    LocationLabel = :location_label,
                    SowingDate = :sowing_date,
                    SimulationStartDate = :simulation_start,
                    SimulationEndDate = :simulation_end,
                    UpdatedAt = SYSUTCDATETIME()
                WHERE
                    CropProfileID = :profile_id
                    AND FarmerID = :farmer_id
                    AND IsActive = 1
            """),
            {
                "crop_name": data.crop_name,
                "soil_profile": data.soil_profile,
                "field_area": data.field_area_ha,
                "latitude": data.latitude,
                "longitude": data.longitude,
                "location_label": data.location_label.strip(),
                "sowing_date": data.sowing_date,
                "simulation_start": data.simulation_start_date,
                "simulation_end": data.simulation_end_date,
                "profile_id": profile_id,
                "farmer_id": user["user_id"]
            }
        )

        if result.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Active crop profile not found"
            )

    return {
        "message": "Crop profile updated successfully",
        "crop_profile_id": profile_id
    }


# =========================================
# 8. DEACTIVATE CROP PROFILE
# =========================================

@router.delete("/{profile_id}")
def deactivate_crop_profile(
    profile_id: int,
    user=Depends(get_current_user)
):
    require_farmer(user)

    with engine.begin() as connection:
        result = connection.execute(
            text("""
                UPDATE dbo.FarmerCropProfiles
                SET
                    IsActive = 0,
                    UpdatedAt = SYSUTCDATETIME()
                WHERE
                    CropProfileID = :profile_id
                    AND FarmerID = :farmer_id
                    AND IsActive = 1
            """),
            {
                "profile_id": profile_id,
                "farmer_id": user["user_id"]
            }
        )

        if result.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Active crop profile not found"
            )

    return {
        "message": "Crop profile deactivated successfully",
        "crop_profile_id": profile_id
    }
