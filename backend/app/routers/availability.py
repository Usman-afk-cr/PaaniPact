from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text

from app.database import engine
from app.security import get_current_user
from app.schemas_availability import AvailabilityCreate, AvailabilityUpdate


router = APIRouter(
    prefix="/availability",
    tags=["Availability Management"]
)


def require_owner(user):
    if user["role"] != "Owner":
        raise HTTPException(
            status_code=403,
            detail="Only tubewell owners can manage availability"
        )


def validate_future(start_time, end_time):
    if start_time <= datetime.now():
        raise HTTPException(
            status_code=400,
            detail="Start time must be in the future"
        )

    if end_time <= start_time:
        raise HTTPException(
            status_code=400,
            detail="End time must be later than start time"
        )


def check_overlap(connection, tubewell_id, start_time, end_time,
                  exclude_slot_id=None):

    sql = """
        SELECT TOP 1 SlotID
        FROM dbo.AvailabilitySlots WITH (UPDLOCK, HOLDLOCK)
        WHERE TubewellID = :tubewell_id
          AND StartTime < :end_time
          AND EndTime > :start_time
    """

    params = {
        "tubewell_id": tubewell_id,
        "start_time": start_time,
        "end_time": end_time
    }

    if exclude_slot_id is not None:
        sql += " AND SlotID <> :exclude_slot_id"
        params["exclude_slot_id"] = exclude_slot_id

    existing = connection.execute(text(sql), params).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="This time overlaps with an existing availability slot"
        )


def check_active_booking(connection, slot_id):
    booking = connection.execute(
        text("""
            SELECT TOP 1 BookingID
            FROM dbo.Bookings
            WHERE SlotID = :slot_id
              AND BookingStatus IN ('Pending', 'Confirmed')
        """),
        {"slot_id": slot_id}
    ).first()

    if booking:
        raise HTTPException(
            status_code=409,
            detail="This slot has a pending or confirmed booking"
        )


# 1. OWNER: CREATE AVAILABILITY SLOT
@router.post("/", status_code=201)
def create_availability(
    data: AvailabilityCreate,
    user=Depends(get_current_user)
):
    require_owner(user)
    validate_future(data.start_time, data.end_time)

    with engine.begin() as connection:

        # Lock and verify tubewell ownership
        well = connection.execute(
            text("""
                SELECT TubewellID
                FROM dbo.Tubewells WITH (UPDLOCK, HOLDLOCK)
                WHERE TubewellID = :tubewell_id
                  AND OwnerID = :owner_id
                  AND IsActive = 1
            """),
            {
                "tubewell_id": data.tubewell_id,
                "owner_id": user["user_id"]
            }
        ).first()

        if not well:
            raise HTTPException(
                status_code=404,
                detail="Active tubewell not found for this owner"
            )

        check_overlap(
            connection,
            data.tubewell_id,
            data.start_time,
            data.end_time
        )

        slot_id = connection.execute(
            text("""
                INSERT INTO dbo.AvailabilitySlots
                    (TubewellID, StartTime, EndTime, IsAvailable)
                OUTPUT INSERTED.SlotID
                VALUES
                    (:tubewell_id, :start_time, :end_time, 1)
            """),
            {
                "tubewell_id": data.tubewell_id,
                "start_time": data.start_time,
                "end_time": data.end_time
            }
        ).scalar_one()

    return {
        "message": "Availability slot created successfully",
        "slot_id": slot_id,
        "is_available": True
    }


# 2. OWNER: VIEW ALL OWN SLOTS
@router.get("/my")
def get_my_availability(user=Depends(get_current_user)):
    require_owner(user)

    with engine.connect() as connection:
        result = connection.execute(
            text("""
                SELECT
                    A.SlotID,
                    A.TubewellID,
                    T.Title AS TubewellTitle,
                    A.StartTime,
                    A.EndTime,
                    A.IsAvailable
                FROM dbo.AvailabilitySlots A
                INNER JOIN dbo.Tubewells T
                    ON A.TubewellID = T.TubewellID
                WHERE T.OwnerID = :owner_id
                ORDER BY A.StartTime DESC
            """),
            {"owner_id": user["user_id"]}
        ).mappings().all()

    return {
        "count": len(result),
        "slots": [dict(row) for row in result]
    }


# 3. FARMER/USER: VIEW AVAILABLE SLOTS FOR A TUBEWELL
@router.get("/tubewell/{tubewell_id}")
def get_tubewell_availability(
    tubewell_id: int,
    user=Depends(get_current_user)
):
    with engine.connect() as connection:
        result = connection.execute(
            text("""
                SELECT
                    A.SlotID,
                    A.TubewellID,
                    A.StartTime,
                    A.EndTime
                FROM dbo.AvailabilitySlots A
                INNER JOIN dbo.Tubewells T
                    ON A.TubewellID = T.TubewellID
                WHERE A.TubewellID = :tubewell_id
                  AND A.IsAvailable = 1
                  AND T.IsActive = 1

                  AND NOT EXISTS (
                      SELECT 1
                      FROM dbo.Bookings B
                      WHERE B.SlotID = A.SlotID
                        AND B.BookingStatus IN ('Pending', 'Confirmed')
                  )
                ORDER BY A.StartTime ASC
            """),
            {
                "tubewell_id": tubewell_id,
                "owner_id": user["user_id"],
                "is_owner": 1 if str(user.get("role", "")).lower() == "owner" else 0
            }
        ).mappings().all()

    return {
        "tubewell_id": tubewell_id,
        "count": len(result),
        "available_slots": [dict(row) for row in result]
    }


# 4. OWNER: UPDATE SLOT
@router.put("/{slot_id}")
def update_availability(
    slot_id: int,
    data: AvailabilityUpdate,
    user=Depends(get_current_user)
):
    require_owner(user)
    validate_future(data.start_time, data.end_time)

    with engine.begin() as connection:

        slot = connection.execute(
            text("""
                SELECT A.SlotID, A.TubewellID
                FROM dbo.AvailabilitySlots A WITH (UPDLOCK, HOLDLOCK)
                INNER JOIN dbo.Tubewells T
                    ON A.TubewellID = T.TubewellID
                WHERE A.SlotID = :slot_id
                  AND T.OwnerID = :owner_id
                  AND T.IsActive = 1
            """),
            {
                "slot_id": slot_id,
                "owner_id": user["user_id"]
            }
        ).first()

        if not slot:
            raise HTTPException(
                status_code=404,
                detail="Availability slot not found for this owner"
            )

        check_active_booking(connection, slot_id)

        check_overlap(
            connection,
            slot.TubewellID,
            data.start_time,
            data.end_time,
            exclude_slot_id=slot_id
        )

        connection.execute(
            text("""
                UPDATE dbo.AvailabilitySlots
                SET StartTime = :start_time,
                    EndTime = :end_time,
                    IsAvailable = :is_available
                WHERE SlotID = :slot_id
            """),
            {
                "start_time": data.start_time,
                "end_time": data.end_time,
                "is_available": data.is_available,
                "slot_id": slot_id
            }
        )

    return {
        "message": "Availability slot updated successfully",
        "slot_id": slot_id,
        "is_available": data.is_available
    }


# 5. OWNER: DEACTIVATE SLOT
@router.delete("/{slot_id}")
def delete_availability(
    slot_id: int,
    user=Depends(get_current_user)
):
    require_owner(user)

    with engine.begin() as connection:

        slot = connection.execute(
            text("""
                SELECT A.SlotID
                FROM dbo.AvailabilitySlots A WITH (UPDLOCK, HOLDLOCK)
                INNER JOIN dbo.Tubewells T
                    ON A.TubewellID = T.TubewellID
                WHERE A.SlotID = :slot_id
                  AND T.OwnerID = :owner_id
                  AND T.IsActive = 1
            """),
            {
                "slot_id": slot_id,
                "owner_id": user["user_id"]
            }
        ).first()

        if not slot:
            raise HTTPException(
                status_code=404,
                detail="Availability slot not found for this owner"
            )

        check_active_booking(connection, slot_id)

        connection.execute(
            text("""
                UPDATE dbo.AvailabilitySlots
                SET IsAvailable = 0
                WHERE SlotID = :slot_id
            """),
            {"slot_id": slot_id}
        )

    return {
        "message": "Availability slot deactivated successfully",
        "slot_id": slot_id
    }

