
from math import radians, sin, cos, asin, sqrt

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text

from app.database import engine
from app.security import get_current_user
from app.schemas_tubewell import TubewellCreate, TubewellUpdate


router = APIRouter(
    prefix="/tubewells",
    tags=["Tubewell Management"]
)


# =========================================
# HELPER: CHECK OWNER ROLE
# =========================================

def require_owner(user):
    if user["role"] != "Owner":
        raise HTTPException(
            status_code=403,
            detail="Only tubewell owners can perform this action"
        )


# =========================================
# 1. REGISTER A TUBEWELL
# =========================================

@router.post("/", status_code=201)
def register_tubewell(
    data: TubewellCreate,
    user=Depends(get_current_user)
):
    require_owner(user)

    with engine.begin() as connection:
        tubewell_id = connection.execute(
            text("""
                INSERT INTO dbo.Tubewells
                (
                    OwnerID,
                    Title,
                    Address,
                    Latitude,
                    Longitude,
                    HourlyRate
                )
                OUTPUT INSERTED.TubewellID
                VALUES
                (
                    :owner_id,
                    :title,
                    :address,
                    :latitude,
                    :longitude,
                    :hourly_rate
                )
            """),
            {
                "owner_id": user["user_id"],
                "title": data.title.strip(),
                "address": data.address.strip(),
                "latitude": data.latitude,
                "longitude": data.longitude,
                "hourly_rate": data.hourly_rate
            }
        ).scalar_one()

    return {
        "message": "Tubewell registered successfully",
        "tubewell_id": tubewell_id,
        "verification_status": "Pending"
    }


# =========================================
# 2. GET OWNER'S TUBEWELLS
# =========================================

@router.get("/my")
def get_my_tubewells(
    user=Depends(get_current_user)
):
    require_owner(user)

    with engine.connect() as connection:
        result = connection.execute(
            text("""
                SELECT
                    TubewellID,
                    Title,
                    Address,
                    Latitude,
                    Longitude,
                    HourlyRate,
                    VerificationStatus,
                    IsActive,
                    CreatedAt
                FROM dbo.Tubewells
                WHERE OwnerID = :owner_id
                ORDER BY CreatedAt DESC
            """),
            {"owner_id": user["user_id"]}
        ).mappings().all()

    return {
        "count": len(result),
        "tubewells": [dict(row) for row in result]
    }


# =========================================
# 3. UPDATE TUBEWELL
# =========================================

@router.put("/{tubewell_id}")
def update_tubewell(
    tubewell_id: int,
    data: TubewellUpdate,
    user=Depends(get_current_user)
):
    require_owner(user)

    with engine.begin() as connection:
        result = connection.execute(
            text("""
                UPDATE dbo.Tubewells
                SET
                    Title = :title,
                    Address = :address,
                    Latitude = :latitude,
                    Longitude = :longitude,
                    HourlyRate = :hourly_rate
                WHERE
                    TubewellID = :tubewell_id
                    AND OwnerID = :owner_id
                    AND IsActive = 1
            """),
            {
                "title": data.title.strip(),
                "address": data.address.strip(),
                "latitude": data.latitude,
                "longitude": data.longitude,
                "hourly_rate": data.hourly_rate,
                "tubewell_id": tubewell_id,
                "owner_id": user["user_id"]
            }
        )

        if result.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Active tubewell not found for this owner"
            )

    return {
        "message": "Tubewell updated successfully",
        "tubewell_id": tubewell_id
    }


# =========================================
# 4. DEACTIVATE TUBEWELL
# =========================================

@router.delete("/{tubewell_id}")
def deactivate_tubewell(
    tubewell_id: int,
    user=Depends(get_current_user)
):
    require_owner(user)

    with engine.begin() as connection:
        result = connection.execute(
            text("""
                UPDATE dbo.Tubewells
                SET IsActive = 0
                WHERE
                    TubewellID = :tubewell_id
                    AND OwnerID = :owner_id
                    AND IsActive = 1
            """),
            {
                "tubewell_id": tubewell_id,
                "owner_id": user["user_id"]
            }
        )

        if result.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Active tubewell not found for this owner"
            )

    return {
        "message": "Tubewell deactivated successfully"
    }


# =========================================
# 5. HAVERSINE DISTANCE CALCULATION
# =========================================

def calculate_distance(lat1, lon1, lat2, lon2):
    """
    Calculate distance between two GPS coordinates in kilometers.
    """

    earth_radius = 6371

    lat1 = radians(float(lat1))
    lon1 = radians(float(lon1))

    lat2 = radians(float(lat2))
    lon2 = radians(float(lon2))

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = (
        sin(dlat / 2) ** 2
        + cos(lat1) * cos(lat2) * sin(dlon / 2) ** 2
    )

    # Prevent floating-point rounding errors
    a = max(0.0, min(1.0, a))

    c = 2 * asin(sqrt(a))

    return earth_radius * c


# =========================================
# 6. FIND NEARBY TUBEWELLS
# =========================================

@router.get("/nearby")
def find_nearby_tubewells(
    latitude: float = Query(..., ge=-90, le=90),
    longitude: float = Query(..., ge=-180, le=180),
    radius_km: float = Query(10, gt=0, le=100),
    max_hourly_rate: float | None = Query(None, gt=0),
    current_user: dict = Depends(get_current_user)
):

    # Fetch active and verified tubewells
    query = text("""
        SELECT
            TubewellID,
            Title,
            Address,
            Latitude,
            Longitude,
            HourlyRate,
            VerificationStatus
        FROM dbo.Tubewells
        WHERE
            IsActive = 1
            AND VerificationStatus = 'Verified'
    """)

    with engine.connect() as connection:
        result = connection.execute(query)
        tubewells = result.mappings().all()

    nearby_results = []

    for well in tubewells:

        distance = calculate_distance(
            latitude,
            longitude,
            well["Latitude"],
            well["Longitude"]
        )

        hourly_rate = float(well["HourlyRate"])

        # Radius filter
        if distance > radius_km:
            continue

        # Maximum hourly price filter
        if (
            max_hourly_rate is not None
            and hourly_rate > max_hourly_rate
        ):
            continue

        nearby_results.append({
            "TubewellID": well["TubewellID"],
            "Title": well["Title"],
            "Address": well["Address"],
            "Latitude": float(well["Latitude"]),
            "Longitude": float(well["Longitude"]),
            "HourlyRate": hourly_rate,
            "DistanceKM": round(distance, 2),
            "VerificationStatus": well["VerificationStatus"]
        })

    # Sort nearest tubewells first
    nearby_results.sort(
        key=lambda item: item["DistanceKM"]
    )

    return {
        "count": len(nearby_results),
        "search_location": {
            "latitude": latitude,
            "longitude": longitude
        },
        "radius_km": radius_km,
        "tubewells": nearby_results
    }
