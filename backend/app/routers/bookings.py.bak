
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
                    A.SlotID,
                    A.TubewellID,
                    A.StartTime,
                    A.EndTime,
                    A.IsAvailable,
                    T.HourlyRate,
                    T.Title
                FROM dbo.AvailabilitySlots A
                    WITH (UPDLOCK, HOLDLOCK)
                INNER JOIN dbo.Tubewells T
                    ON A.TubewellID = T.TubewellID
                WHERE A.SlotID = :slot_id
                  AND T.IsActive = 1
                  AND T.VerificationStatus = 'Verified'
            """),
            {"slot_id": data.slot_id}
        ).mappings().first()

        if not slot:
            raise HTTPException(
                status_code=404,
                detail="Verified tubewell slot not found"
            )

        if not slot["IsAvailable"]:
            raise HTTPException(
                status_code=409,
                detail="This availability slot is disabled"
            )

        if slot["StartTime"] <= datetime.now():
            raise HTTPException(
                status_code=400,
                detail="This time slot is in the past"
            )

        # Check existing pending or confirmed bookings.
        existing = connection.execute(
            text("""
                SELECT TOP 1 BookingID
                FROM dbo.Bookings WITH (UPDLOCK, HOLDLOCK)
                WHERE SlotID = :slot_id
                  AND BookingStatus IN ('Pending', 'Confirmed')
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
                INSERT INTO dbo.Bookings
                (
                    SlotID,
                    FarmerID,
                    RequestedStart,
                    RequestedEnd,
                    AgreedRate,
                    BookingStatus
                )
                OUTPUT INSERTED.BookingID
                VALUES
                (
                    :slot_id,
                    :farmer_id,
                    :start_time,
                    :end_time,
                    :agreed_rate,
                    'Pending'
                )
            """),
            {
                "slot_id": data.slot_id,
                "farmer_id": user["user_id"],
                "start_time": slot["StartTime"],
                "end_time": slot["EndTime"],
                "agreed_rate": slot["HourlyRate"]
            }
        ).scalar_one()

    return {
        "message": "Booking request submitted successfully",
        "booking_id": booking_id,
        "slot_id": data.slot_id,
        "tubewell": slot["Title"],
        "agreed_hourly_rate": float(slot["HourlyRate"]),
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
                    B.BookingID,
                    B.SlotID,
                    B.RequestedStart,
                    B.RequestedEnd,
                    B.AgreedRate,
                    B.BookingStatus,
                    B.CreatedAt,
                    T.TubewellID,
                    T.Title AS TubewellTitle,
                    T.Address,
                    U.FullName AS OwnerName,
                    U.Phone AS OwnerPhone
                FROM dbo.Bookings B
                INNER JOIN dbo.AvailabilitySlots A
                    ON B.SlotID = A.SlotID
                INNER JOIN dbo.Tubewells T
                    ON A.TubewellID = T.TubewellID
                INNER JOIN dbo.AppUsers U
                    ON T.OwnerID = U.UserID
                WHERE B.FarmerID = :farmer_id
                ORDER BY B.CreatedAt DESC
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
                    B.BookingID,
                    B.SlotID,
                    B.RequestedStart,
                    B.RequestedEnd,
                    B.AgreedRate,
                    B.BookingStatus,
                    B.CreatedAt,
                    T.TubewellID,
                    T.Title AS TubewellTitle,
                    F.UserID AS FarmerID,
                    F.FullName AS FarmerName,
                    F.Phone AS FarmerPhone
                FROM dbo.Bookings B
                INNER JOIN dbo.AvailabilitySlots A
                    ON B.SlotID = A.SlotID
                INNER JOIN dbo.Tubewells T
                    ON A.TubewellID = T.TubewellID
                INNER JOIN dbo.AppUsers F
                    ON B.FarmerID = F.UserID
                WHERE T.OwnerID = :owner_id
                ORDER BY B.CreatedAt DESC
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
                    B.BookingID,
                    B.BookingStatus,
                    B.RequestedStart,
                    T.OwnerID
                FROM dbo.Bookings B WITH (UPDLOCK, HOLDLOCK)
                INNER JOIN dbo.AvailabilitySlots A
                    ON B.SlotID = A.SlotID
                INNER JOIN dbo.Tubewells T
                    ON A.TubewellID = T.TubewellID
                WHERE B.BookingID = :booking_id
                  AND T.OwnerID = :owner_id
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

        if booking["BookingStatus"] != "Pending":
            raise HTTPException(
                status_code=409,
                detail="Only pending bookings can be accepted or rejected"
            )

        if (
            data.decision == "Confirmed"
            and booking["RequestedStart"] <= datetime.now()
        ):
            raise HTTPException(
                status_code=400,
                detail="Cannot confirm a booking whose start time has passed"
            )

        connection.execute(
            text("""
                UPDATE dbo.Bookings
                SET BookingStatus = :status
                WHERE BookingID = :booking_id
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
                    BookingID,
                    BookingStatus,
                    RequestedStart
                FROM dbo.Bookings WITH (UPDLOCK, HOLDLOCK)
                WHERE BookingID = :booking_id
                  AND FarmerID = :farmer_id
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

        if booking["BookingStatus"] not in ("Pending", "Confirmed"):
            raise HTTPException(
                status_code=409,
                detail="This booking cannot be cancelled"
            )

        if booking["RequestedStart"] <= datetime.now():
            raise HTTPException(
                status_code=400,
                detail="Booking cannot be cancelled after its start time"
            )

        connection.execute(
            text("""
                UPDATE dbo.Bookings
                SET BookingStatus = 'Cancelled'
                WHERE BookingID = :booking_id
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
                    B.BookingID,
                    B.BookingStatus,
                    B.RequestedEnd
                FROM dbo.Bookings B WITH (UPDLOCK, HOLDLOCK)
                INNER JOIN dbo.AvailabilitySlots A
                    ON B.SlotID = A.SlotID
                INNER JOIN dbo.Tubewells T
                    ON A.TubewellID = T.TubewellID
                WHERE B.BookingID = :booking_id
                  AND T.OwnerID = :owner_id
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

        if booking["BookingStatus"] != "Confirmed":
            raise HTTPException(
                status_code=409,
                detail="Only confirmed bookings can be completed"
            )

        if booking["RequestedEnd"] > datetime.now():
            raise HTTPException(
                status_code=400,
                detail="Booking cannot be completed before its end time"
            )

        connection.execute(
            text("""
                UPDATE dbo.Bookings
                SET BookingStatus = 'Completed'
                WHERE BookingID = :booking_id
            """),
            {"booking_id": booking_id}
        )

    return {
        "message": "Booking marked as completed",
        "booking_id": booking_id,
        "booking_status": "Completed"
    }
