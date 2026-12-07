from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text

from app.database import engine
from app.security import get_current_user
from app.schemas_booking import (
    BookingCreate,
    BookingResponseRequest
)


router = APIRouter(
    prefix="/bookings",
    tags=["Booking Management"]
)


def require_role(user, role):
    if user["role"] != role:
        raise HTTPException(
            status_code=403,
            detail=f"Only {role} users can perform this action"
        )


# 1. FARMER: CREATE BOOKING
@router.post("/", status_code=201)
def create_booking(
    data: BookingCreate,
    user=Depends(get_current_user)
):
    require_role(user, "Farmer")

    with engine.begin() as connection:

        # Lock the slot so simultaneous booking requests
        # cannot reserve the same slot.
        slot = connection.execute(
            text("""
                SELECT
                    a.slotid,
                    a.tubewellid,
                    a.starttime,
                    a.endtime,
                    a.isavailable,
                    t.hourlyrate,
                    t.title
                FROM availabilityslots a
                INNER JOIN tubewells t
                    ON a.tubewellid = t.tubewellid
                WHERE a.slotid = :slot_id
                  AND t.isactive = TRUE
                FOR UPDATE OF a
            """),
            {"slot_id": data.slot_id}
        ).mappings().first()

        if not slot:
            raise HTTPException(
                status_code=404,
                detail="Active tubewell slot not found"
            )

        if not slot["isavailable"]:
            raise HTTPException(
                status_code=409,
                detail="This availability slot is disabled"
            )

        if slot["starttime"] <= datetime.now():
            raise HTTPException(
                status_code=400,
                detail="This time slot is in the past"
            )

        # Check existing pending or confirmed bookings.
        existing = connection.execute(
            text("""
                SELECT bookingid
                FROM bookings
                WHERE slotid = :slot_id
                  AND bookingstatus IN ('Pending', 'Confirmed')
                LIMIT 1
                FOR UPDATE
            """),
            {"slot_id": data.slot_id}
        ).first()

        if existing:
            raise HTTPException(
                status_code=409,
                detail="This slot already has an active booking"
            )

        booking_id = connection.execute(
            text("""
                INSERT INTO bookings
                (
                    slotid,
                    farmerid,
                    requestedstart,
                    requestedend,
                    agreedrate,
                    bookingstatus
                )
                VALUES
                (
                    :slot_id,
                    :farmer_id,
                    :start_time,
                    :end_time,
                    :agreed_rate,
                    'Pending'
                )
                RETURNING bookingid
            """),
            {
                "slot_id": data.slot_id,
                "farmer_id": user["user_id"],
                "start_time": slot["starttime"],
                "end_time": slot["endtime"],
                "agreed_rate": slot["hourlyrate"]
            }
        ).scalar_one()

    return {
        "message": "Booking request submitted successfully",
        "booking_id": booking_id,
        "slot_id": data.slot_id,
        "tubewell": slot["title"],
        "agreed_hourly_rate": float(slot["hourlyrate"]),
        "booking_status": "Pending"
    }


# 2. FARMER: VIEW OWN BOOKINGS
@router.get("/my")
def get_my_bookings(user=Depends(get_current_user)):
    require_role(user, "Farmer")

    with engine.connect() as connection:
        result = connection.execute(
            text("""
                SELECT
                    b.bookingid,
                    b.slotid,
                    b.requestedstart,
                    b.requestedend,
                    b.agreedrate,
                    b.bookingstatus,
                    b.createdat,
                    t.tubewellid,
                    t.title AS tubewelltitle,
                    t.address,
                    u.fullname AS ownername,
                    u.phone AS ownerphone
                FROM bookings b
                INNER JOIN availabilityslots a
                    ON b.slotid = a.slotid
                INNER JOIN tubewells t
                    ON a.tubewellid = t.tubewellid
                INNER JOIN appusers u
                    ON t.ownerid = u.userid
                WHERE b.farmerid = :farmer_id
                ORDER BY b.createdat DESC
            """),
            {"farmer_id": user["user_id"]}
        ).mappings().all()

    return {
        "count": len(result),
        "bookings": [dict(row) for row in result]
    }


# 3. OWNER: VIEW RECEIVED BOOKINGS
@router.get("/owner")
def get_owner_bookings(user=Depends(get_current_user)):
    require_role(user, "Owner")

    with engine.connect() as connection:
        result = connection.execute(
            text("""
                SELECT
                    b.bookingid,
                    b.slotid,
                    b.requestedstart,
                    b.requestedend,
                    b.agreedrate,
                    b.bookingstatus,
                    b.createdat,
                    t.tubewellid,
                    t.title AS tubewelltitle,
                    f.userid AS farmerid,
                    f.fullname AS farmername,
                    f.phone AS farmerphone
                FROM bookings b
                INNER JOIN availabilityslots a
                    ON b.slotid = a.slotid
                INNER JOIN tubewells t
                    ON a.tubewellid = t.tubewellid
                INNER JOIN appusers f
                    ON b.farmerid = f.userid
                WHERE t.ownerid = :owner_id
                ORDER BY b.createdat DESC
            """),
            {"owner_id": user["user_id"]}
        ).mappings().all()

    return {
        "count": len(result),
        "bookings": [dict(row) for row in result]
    }


# 4. OWNER: ACCEPT OR REJECT BOOKING
@router.post("/{booking_id}/respond")
def respond_to_booking(
    booking_id: int,
    data: BookingResponseRequest,
    user=Depends(get_current_user)
):
    require_role(user, "Owner")

    with engine.begin() as connection:

        booking = connection.execute(
            text("""
                SELECT
                    b.bookingid,
                    b.bookingstatus,
                    b.requestedstart,
                    t.ownerid
                FROM bookings b
                INNER JOIN availabilityslots a
                    ON b.slotid = a.slotid
                INNER JOIN tubewells t
                    ON a.tubewellid = t.tubewellid
                WHERE b.bookingid = :booking_id
                  AND t.ownerid = :owner_id
                FOR UPDATE OF b
            """),
            {
                "booking_id": booking_id,
                "owner_id": user["user_id"]
            }
        ).mappings().first()

        if not booking:
            raise HTTPException(
                status_code=404,
                detail="Booking not found for this owner"
            )

        if booking["bookingstatus"] != "Pending":
            raise HTTPException(
                status_code=409,
                detail="Only pending bookings can be accepted or rejected"
            )

        if (
            data.decision == "Confirmed"
            and booking["requestedstart"] <= datetime.now()
        ):
            raise HTTPException(
                status_code=400,
                detail="Cannot confirm a booking whose start time has passed"
            )

        connection.execute(
            text("""
                UPDATE bookings
                SET bookingstatus = :status
                WHERE bookingid = :booking_id
            """),
            {
                "status": data.decision,
                "booking_id": booking_id
            }
        )

    return {
        "message": f"Booking {data.decision.lower()} successfully",
        "booking_id": booking_id,
        "booking_status": data.decision
    }


# 5. FARMER: CANCEL BOOKING
@router.post("/{booking_id}/cancel")
def cancel_booking(
    booking_id: int,
    user=Depends(get_current_user)
):
    require_role(user, "Farmer")

    with engine.begin() as connection:

        booking = connection.execute(
            text("""
                SELECT
                    bookingid,
                    bookingstatus,
                    requestedstart
                FROM bookings
                WHERE bookingid = :booking_id
                  AND farmerid = :farmer_id
                FOR UPDATE
            """),
            {
                "booking_id": booking_id,
                "farmer_id": user["user_id"]
            }
        ).mappings().first()

        if not booking:
            raise HTTPException(
                status_code=404,
                detail="Booking not found"
            )

        if booking["bookingstatus"] not in ("Pending", "Confirmed"):
            raise HTTPException(
                status_code=409,
                detail="This booking cannot be cancelled"
            )

        if booking["requestedstart"] <= datetime.now():
            raise HTTPException(
                status_code=400,
                detail="Booking cannot be cancelled after its start time"
            )

        connection.execute(
            text("""
                UPDATE bookings
                SET bookingstatus = 'Cancelled'
                WHERE bookingid = :booking_id
            """),
            {"booking_id": booking_id}
        )

    return {
        "message": "Booking cancelled successfully",
        "booking_id": booking_id,
        "booking_status": "Cancelled"
    }


# 6. OWNER: MARK CONFIRMED BOOKING COMPLETED
@router.post("/{booking_id}/complete")
def complete_booking(
    booking_id: int,
    user=Depends(get_current_user)
):
    require_role(user, "Owner")

    with engine.begin() as connection:

        booking = connection.execute(
            text("""
                SELECT
                    b.bookingid,
                    b.bookingstatus,
                    b.requestedend
                FROM bookings b
                INNER JOIN availabilityslots a
                    ON b.slotid = a.slotid
                INNER JOIN tubewells t
                    ON a.tubewellid = t.tubewellid
                WHERE b.bookingid = :booking_id
                  AND t.ownerid = :owner_id
                FOR UPDATE OF b
            """),
            {
                "booking_id": booking_id,
                "owner_id": user["user_id"]
            }
        ).mappings().first()

        if not booking:
            raise HTTPException(
                status_code=404,
                detail="Booking not found for this owner"
            )

        if booking["bookingstatus"] != "Confirmed":
            raise HTTPException(
                status_code=409,
                detail="Only confirmed bookings can be completed"
            )

        if booking["requestedend"] > datetime.now():
            raise HTTPException(
                status_code=400,
                detail="Booking cannot be completed before its end time"
            )

        connection.execute(
            text("""
                UPDATE bookings
                SET bookingstatus = 'Completed'
                WHERE bookingid = :booking_id
            """),
            {"booking_id": booking_id}
        )

    return {
        "message": "Booking marked as completed",
        "booking_id": booking_id,
        "booking_status": "Completed"
    }