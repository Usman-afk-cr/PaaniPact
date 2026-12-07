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
        SELECT slotid
        FROM availabilityslots
        WHERE tubewellid = :tubewell_id
          AND starttime < :end_time
          AND endtime > :start_time
    """

    params = {
        "tubewell_id": tubewell_id,
        "start_time": start_time,
        "end_time": end_time
    }

    if exclude_slot_id is not None:
        sql += " AND slotid <> :exclude_slot_id"
        params["exclude_slot_id"] = exclude_slot_id

    sql += " LIMIT 1 FOR UPDATE"

    existing = connection.execute(text(sql), params).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="This time overlaps with an existing availability slot"
        )


def check_active_booking(connection, slot_id):
    booking = connection.execute(
        text("""
            SELECT bookingid
            FROM bookings
            WHERE slotid = :slot_id
              AND bookingstatus IN ('Pending', 'Confirmed')
            LIMIT 1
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
                SELECT tubewellid
                FROM tubewells
                WHERE tubewellid = :tubewell_id
                  AND ownerid = :owner_id
                  AND isactive = TRUE
                FOR UPDATE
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
                INSERT INTO availabilityslots
                    (tubewellid, starttime, endtime, isavailable)
                VALUES
                    (:tubewell_id, :start_time, :end_time, TRUE)
                RETURNING slotid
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
                    a.slotid,
                    a.tubewellid,
                    t.title AS tubewelltitle,
                    a.starttime,
                    a.endtime,
                    a.isavailable
                FROM availabilityslots a
                INNER JOIN tubewells t
                    ON a.tubewellid = t.tubewellid
                WHERE t.ownerid = :owner_id
                ORDER BY a.starttime DESC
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
                    a.slotid,
                    a.tubewellid,
                    a.starttime,
                    a.endtime
                FROM availabilityslots a
                INNER JOIN tubewells t
                    ON a.tubewellid = t.tubewellid
                WHERE a.tubewellid = :tubewell_id
                  AND a.isavailable = TRUE
                  AND t.isactive = TRUE
                  AND NOT EXISTS (
                      SELECT 1
                      FROM bookings b
                      WHERE b.slotid = a.slotid
                        AND b.bookingstatus IN ('Pending', 'Confirmed')
                  )
                ORDER BY a.starttime ASC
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
                SELECT a.slotid, a.tubewellid
                FROM availabilityslots a
                INNER JOIN tubewells t
                    ON a.tubewellid = t.tubewellid
                WHERE a.slotid = :slot_id
                  AND t.ownerid = :owner_id
                  AND t.isactive = TRUE
                FOR UPDATE OF a
            """),
            {
                "slot_id": slot_id,
                "owner_id": user["user_id"]
            }
        ).mappings().first()

        if not slot:
            raise HTTPException(
                status_code=404,
                detail="Availability slot not found for this owner"
            )

        check_active_booking(connection, slot_id)

        check_overlap(
            connection,
            slot["tubewellid"],
            data.start_time,
            data.end_time,
            exclude_slot_id=slot_id
        )

        connection.execute(
            text("""
                UPDATE availabilityslots
                SET starttime = :start_time,
                    endtime = :end_time,
                    isavailable = :is_available
                WHERE slotid = :slot_id
            """),
            {
                "start_time": data.start_time,
                "end_time": data.end_time,
                "is_available": bool(data.is_available),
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
                SELECT a.slotid
                FROM availabilityslots a
                INNER JOIN tubewells t
                    ON a.tubewellid = t.tubewellid
                WHERE a.slotid = :slot_id
                  AND t.ownerid = :owner_id
                  AND t.isactive = TRUE
                FOR UPDATE OF a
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
                UPDATE availabilityslots
                SET isavailable = FALSE
                WHERE slotid = :slot_id
            """),
            {"slot_id": slot_id}
        )

    return {
        "message": "Availability slot deactivated successfully",
        "slot_id": slot_id
    }

