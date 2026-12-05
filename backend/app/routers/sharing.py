from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from decimal import Decimal
from datetime import date, datetime, timedelta
from pydantic import BaseModel, Field

from app.services.agricultural_intelligence import get_farmer_water_urgency
from app.services.fairturn_engine import allocate_fair_turn, build_turn_order
from app.services.faircost_engine import (
    calculate_cost_shares,
    calculate_overtime_cost,
)

from app.database import engine
from app.security import get_current_user
from app.schemas_sharing import (
    SharedSessionCreate,
    SharedSessionJoin
)

router = APIRouter(
    prefix="/sharing",
    tags=["Shared Water Management"]
)


def require_role(user, role):
    if user["role"] != role:
        raise HTTPException(
            status_code=403,
            detail=f"Only {role} users can perform this action"
        )


# --------------------------------------------------
# 1. OWNER CREATES SHARED SESSION
# --------------------------------------------------

@router.post("/sessions")
def create_shared_session(
    data: SharedSessionCreate,
    current_user: dict = Depends(get_current_user)
):
    require_role(current_user, "Owner")

    try:
        with engine.begin() as connection:

            # Lock and validate the owner's availability slot
            slot = connection.execute(
                text("""
                    SELECT
                        a.SlotID,
                        a.TubewellID,
                        a.StartTime,
                        a.EndTime,
                        a.IsAvailable,
                        t.OwnerID,
                        t.IsActive,
                        t.VerificationStatus
                    FROM dbo.AvailabilitySlots AS a WITH (UPDLOCK, HOLDLOCK)
                    INNER JOIN dbo.Tubewells AS t
                          ON t.TubewellID = a.TubewellID
                    WHERE a.SlotID = :slot_id
                """),
                {"slot_id": data.slot_id}
            ).mappings().first()

            if not slot:
                raise HTTPException(
                    status_code=404,
                    detail="Availability slot not found"
                )

            if slot["OwnerID"] != current_user["user_id"]:
                raise HTTPException(
                    status_code=403,
                    detail="You do not own this tubewell"
                )

            if not slot["IsActive"]:
                raise HTTPException(
                    status_code=400,
                    detail="Tubewell is inactive or not verified"
                )

            if not slot["IsAvailable"]:
                raise HTTPException(
                    status_code=409,
                    detail="This slot is not available"
                )

            # Prevent conflict with active normal bookings
            active_booking = connection.execute(
                text("""
                    SELECT TOP 1 BookingID
                    FROM dbo.Bookings WITH (UPDLOCK, HOLDLOCK)
                    WHERE SlotID = :slot_id
                    AND BookingStatus IN ('Pending', 'Confirmed')
                """),
                {"slot_id": data.slot_id}
            ).first()

            if active_booking:
                raise HTTPException(
                    status_code=409,
                    detail="This slot already has an active booking"
                )

            # Create shared session
            result = connection.execute(
                text("""
                    INSERT INTO dbo.SharedWaterSessions
                    (
                        SlotID,
                        OwnerID,
                        SessionTitle,
                        FixedCostTotal,
                        VariableCostTotal,
                        MaxParticipants,
                        SessionStatus
                    )
                    OUTPUT INSERTED.SessionID
                    VALUES
                    (
                        :slot_id,
                        :owner_id,
                        :title,
                        :fixed_cost,
                        :variable_cost,
                        :max_participants,
                        'Open'
                    )
                """),
                {
                    "slot_id": data.slot_id,
                    "owner_id": current_user["user_id"],
                    "title": data.session_title,
                    "fixed_cost": data.fixed_cost_total,
                    "variable_cost": data.variable_cost_total,
                    "max_participants": data.max_participants
                }
            )

            session_id = result.scalar_one()

            # Reserve slot for this shared session
            connection.execute(
                text("""
                    UPDATE dbo.AvailabilitySlots
                    SET IsAvailable = 0
                    WHERE SlotID = :slot_id
                """),
                {"slot_id": data.slot_id}
            )

        return {
            "message": "Shared water session created successfully",
            "session_id": session_id,
            "status": "Open"
        }

    except IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="A shared session already exists for this slot"
        )


# --------------------------------------------------
# 2. FARMERS DISCOVER OPEN SESSIONS
# --------------------------------------------------

@router.get("/open")
def get_open_sessions(
    current_user: dict = Depends(get_current_user)
):
    with engine.connect() as connection:
        rows = connection.execute(
            text("""
                SELECT
                    s.SessionID,
                    s.SlotID,
                    a.TubewellID,
                    s.OwnerID,
                    s.SessionTitle,
                    s.FixedCostTotal,
                    s.VariableCostTotal,
                    s.MaxParticipants,
                    s.SessionStatus,
                    s.CompletedAt,
                    a.StartTime,
                    a.EndTime,
                    t.Title AS TubewellTitle,
                    t.Address,
                    t.Latitude,
                    t.Longitude,
                    t.HourlyRate,
                    u.FullName AS OwnerName,
                    (
                        SELECT COUNT(*)
                        FROM dbo.SharedWaterParticipants p
                        WHERE p.SessionID = s.SessionID
                        AND p.ParticipantStatus IN ('Joined', 'Allocated', 'Completed')
                    ) AS ParticipantCount
                FROM dbo.SharedWaterSessions s
                INNER JOIN dbo.AvailabilitySlots a
                    ON a.SlotID = s.SlotID
                INNER JOIN dbo.Tubewells t
                    ON t.TubewellID = a.TubewellID
                INNER JOIN dbo.AppUsers u
                    ON u.UserID = s.OwnerID
                WHERE s.SessionStatus = 'Open'
                AND t.IsActive = 1
                ORDER BY a.StartTime ASC
            """)
        ).mappings().all()

    return {
        "count": len(rows),
        "sessions": [dict(row) for row in rows]
    }
# --------------------------------------------------
# 3. FARMER JOINS A SHARED SESSION
# --------------------------------------------------

@router.post("/sessions/{session_id}/join")
def join_shared_session(
    session_id: int,
    data: SharedSessionJoin,
    current_user: dict = Depends(get_current_user)
):
    require_role(current_user, "Farmer")

    try:
        with engine.begin() as connection:

            session = connection.execute(
                text("""
                    SELECT
                        SessionID,
                        OwnerID,
                        MaxParticipants,
                        SessionStatus
                    FROM dbo.SharedWaterSessions
                    WITH (UPDLOCK, HOLDLOCK)
                    WHERE SessionID = :session_id
                """),
                {"session_id": session_id}
            ).mappings().first()

            if not session:
                raise HTTPException(
                    status_code=404,
                    detail="Shared session not found"
                )

            if session["SessionStatus"] != "Open":
                raise HTTPException(
                    status_code=400,
                    detail="This session is no longer open"
                )

            if session["OwnerID"] == current_user["user_id"]:
                raise HTTPException(
                    status_code=400,
                    detail="Owner cannot join their own session"
                )

            existing = connection.execute(
                text("""
                    SELECT ParticipantID
                    FROM dbo.SharedWaterParticipants
                    WHERE SessionID = :session_id
                    AND FarmerID = :farmer_id
                """),
                {
                    "session_id": session_id,
                    "farmer_id": current_user["user_id"]
                }
            ).first()

            if existing:
                raise HTTPException(
                    status_code=409,
                    detail="You have already joined this session"
                )

            count = connection.execute(
                text("""
                    SELECT COUNT(*)
                    FROM dbo.SharedWaterParticipants
                    WHERE SessionID = :session_id
                    AND ParticipantStatus IN ('Joined', 'Allocated')
                """),
                {"session_id": session_id}
            ).scalar_one()

            if count >= session["MaxParticipants"]:
                raise HTTPException(
                    status_code=409,
                    detail="Session has reached maximum participants"
                )

            if data.crop_profile_id is not None:
                crop_profile = connection.execute(
                    text("""
                        SELECT CropProfileID
                        FROM dbo.FarmerCropProfiles
                        WHERE CropProfileID = :profile_id
                          AND FarmerID = :farmer_id
                          AND IsActive = 1
                    """),
                    {
                        "profile_id": data.crop_profile_id,
                        "farmer_id": current_user["user_id"],
                    }
                ).first()

                if not crop_profile:
                    raise HTTPException(
                        status_code=400,
                        detail="Selected crop profile is invalid or inactive"
                    )

            result = connection.execute(
                text("""
                    INSERT INTO dbo.SharedWaterParticipants
                    (
                        SessionID,
                        FarmerID,
                        RequestedMinutes,
                        ParticipantStatus
                    )
                    OUTPUT INSERTED.ParticipantID
                    VALUES
                    (
                        :session_id,
                        :farmer_id,
                        :requested_minutes,
                        'Joined'
                    )
                """),
                {
                    "session_id": session_id,
                    "farmer_id": current_user["user_id"],
                    "requested_minutes": data.requested_minutes
                }
            )

            participant_id = result.scalar_one()

        return {
            "message": "Successfully joined shared session",
            "participant_id": participant_id,
            "session_id": session_id,
            "requested_minutes": data.requested_minutes,
            "crop_profile_id": data.crop_profile_id,
            "participant_status": "Joined",
        }

    except IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="You have already joined this session"
        )


# --------------------------------------------------
# 4. GET SESSION DETAILS
# --------------------------------------------------

@router.get("/sessions/{session_id}")
def get_session_details(
    session_id: int,
    current_user: dict = Depends(get_current_user)
):
    with engine.connect() as connection:

        session = connection.execute(
            text("""
                SELECT
                    s.SessionID,
                    s.SlotID,
                    s.OwnerID,
                    s.SessionTitle,
                    s.FixedCostTotal,
                    s.VariableCostTotal,
                    s.MaxParticipants,
                    s.SessionStatus,
                    s.CompletedAt,
                    a.StartTime,
                    a.EndTime,
                    t.Title AS TubewellTitle,
                    t.HourlyRate
                FROM dbo.SharedWaterSessions s
                INNER JOIN dbo.AvailabilitySlots a
                    ON a.SlotID = s.SlotID
                INNER JOIN dbo.Tubewells t
                    ON t.TubewellID = a.TubewellID
                WHERE s.SessionID = :session_id
            """),
            {"session_id": session_id}
        ).mappings().first()

        if not session:
            raise HTTPException(
                status_code=404,
                detail="Session not found"
            )

        is_owner = session["OwnerID"] == current_user["user_id"]

        is_participant = connection.execute(
            text("""
                SELECT ParticipantID
                FROM dbo.SharedWaterParticipants
                WHERE SessionID = :session_id
                AND FarmerID = :farmer_id
                AND ParticipantStatus IN ('Joined', 'Allocated', 'Completed')
            """),
            {
                "session_id": session_id,
                "farmer_id": current_user["user_id"]
            }
        ).first()

        is_open_farmer = (
            current_user.get("role") == "Farmer"
            and session["SessionStatus"] == "Open"
        )

        if not is_owner and not is_participant and not is_open_farmer:
            raise HTTPException(
                status_code=403,
                detail="You are not authorized to view this session"
            )

        participants = connection.execute(
            text("""
                SELECT
                    p.ParticipantID,
                    p.FarmerID,
                    u.FullName AS FarmerName,
                    p.RequestedMinutes,
                    CASE WHEN :is_owner = 1 OR p.FarmerID = :farmer_id THEN p.AllocatedMinutes END AS AllocatedMinutes,
                    CASE WHEN :is_owner = 1 OR p.FarmerID = :farmer_id THEN p.PriorityScore END AS PriorityScore,
                    CASE WHEN :is_owner = 1 OR p.FarmerID = :farmer_id THEN p.PriorityWeight END AS PriorityWeight,
                    CASE WHEN :is_owner = 1 OR p.FarmerID = :farmer_id THEN p.TurnOrder END AS TurnOrder,
                    p.ParticipantStatus
                FROM dbo.SharedWaterParticipants p
                INNER JOIN dbo.AppUsers u
                    ON u.UserID = p.FarmerID
                WHERE p.SessionID = :session_id
                ORDER BY p.TurnOrder, p.JoinedAt
            """),
            {
                "session_id": session_id,
                "is_owner": int(is_owner),
                "farmer_id": current_user["user_id"],
            }
        ).mappings().all()

    return {
        "session": dict(session),
        "participants": [dict(p) for p in participants],
        "participant_count": len(participants)
    }


# --------------------------------------------------
# 5. OWNER VIEWS THEIR SESSIONS
# --------------------------------------------------

@router.get("/my-sessions")
def get_my_sessions(
    current_user: dict = Depends(get_current_user)
):
    require_role(current_user, "Owner")

    with engine.connect() as connection:
        rows = connection.execute(
            text("""
                SELECT
                    s.SessionID,
                    s.SlotID,
                    a.TubewellID,
                    s.SessionTitle,
                    s.FixedCostTotal,
                    s.VariableCostTotal,
                    s.MaxParticipants,
                    s.SessionStatus,
                    s.CompletedAt,
                    a.StartTime,
                    a.EndTime,
                    t.Title AS TubewellTitle,
                    (
                        SELECT COUNT(*)
                        FROM dbo.SharedWaterParticipants p
                        WHERE p.SessionID = s.SessionID
                        AND p.ParticipantStatus IN ('Joined', 'Allocated', 'Completed')
                    ) AS ParticipantCount
                FROM dbo.SharedWaterSessions s
                INNER JOIN dbo.AvailabilitySlots a
                    ON a.SlotID = s.SlotID
                INNER JOIN dbo.Tubewells t
                    ON t.TubewellID = a.TubewellID
                WHERE s.OwnerID = :owner_id
                ORDER BY s.CreatedAt DESC
            """),
            {"owner_id": current_user["user_id"]}
        ).mappings().all()

    return {
        "count": len(rows),
        "sessions": [dict(row) for row in rows]
    }


# --------------------------------------------------
# 6. FARMER VIEWS THEIR PARTICIPATION
# --------------------------------------------------

@router.get("/my-participation")
def get_my_participation(
    current_user: dict = Depends(get_current_user)
):
    require_role(current_user, "Farmer")

    with engine.connect() as connection:
        rows = connection.execute(
            text("""
                SELECT
                    p.ParticipantID,
                    p.SessionID,
                    p.FarmerID,
                    p.RequestedMinutes,
                    p.AllocatedMinutes,
                    p.PriorityScore,
                    p.PriorityWeight,
                    p.TurnOrder,
                    p.FixedCostShare,
                    p.VariableCostShare,
                    p.ParticipantStatus,
                    p.JoinedAt,
                    s.CompletedAt,
                    s.MaxParticipants,
                    s.FixedCostTotal,
                    s.VariableCostTotal,
                    s.SessionTitle,
                    s.SessionStatus,
                    s.OwnerID,
                    u.FullName AS OwnerName,
                    a.StartTime,
                    a.EndTime,
                    t.Title AS TubewellTitle,
                    t.Address,
                    (
                        SELECT COUNT(*)
                        FROM dbo.SharedWaterParticipants member
                        WHERE member.SessionID = p.SessionID
                          AND member.ParticipantStatus IN ('Joined', 'Allocated', 'Completed')
                    ) AS ParticipantCount,
                    (
                        SELECT SUM(requested.RequestedMinutes)
                        FROM dbo.SharedWaterParticipants requested
                        WHERE requested.SessionID = p.SessionID
                          AND requested.ParticipantStatus IN ('Joined', 'Allocated', 'Completed')
                    ) AS TotalRequestedMinutes,
                    (
                        SELECT SUM(previous.AllocatedMinutes)
                        FROM dbo.SharedWaterParticipants previous
                        WHERE previous.SessionID = p.SessionID
                          AND previous.ParticipantStatus IN ('Allocated', 'Completed')
                          AND (
                              previous.TurnOrder < p.TurnOrder
                              OR (
                                  previous.TurnOrder = p.TurnOrder
                                  AND (
                                      previous.JoinedAt < p.JoinedAt
                                      OR (
                                          previous.JoinedAt = p.JoinedAt
                                          AND previous.ParticipantID < p.ParticipantID
                                      )
                                  )
                              )
                          )
                    ) AS MinutesBeforeTurn,
                    (
                        SELECT SUM(w.ActualMinutes)
                        FROM dbo.WaterUsageRecords w
                        WHERE w.ParticipantID = p.ParticipantID
                    ) AS ActualMinutes,
                    (
                        SELECT SUM(w.ActualWaterM3)
                        FROM dbo.WaterUsageRecords w
                        WHERE w.ParticipantID = p.ParticipantID
                    ) AS ActualWaterM3
                FROM dbo.SharedWaterParticipants p
                INNER JOIN dbo.SharedWaterSessions s
                    ON s.SessionID = p.SessionID
                INNER JOIN dbo.AppUsers u
                    ON u.UserID = s.OwnerID
                INNER JOIN dbo.AvailabilitySlots a
                    ON a.SlotID = s.SlotID
                INNER JOIN dbo.Tubewells t
                    ON t.TubewellID = a.TubewellID
                WHERE p.FarmerID = :farmer_id
                ORDER BY p.JoinedAt DESC
            """),
            {"farmer_id": current_user["user_id"]}
        ).mappings().all()

    return {
        "count": len(rows),
        "participations": [dict(row) for row in rows]
    }


@router.get("/usage")
def get_shared_usage(
    current_user: dict = Depends(get_current_user)
):
    role = current_user.get("role")
    if role == "Owner":
        where_clause = "s.OwnerID = :user_id"
    elif role == "Farmer":
        where_clause = "p.FarmerID = :user_id"
    else:
        raise HTTPException(
            status_code=403,
            detail="Only Owners and Farmers can view shared-session usage"
        )

    with engine.connect() as connection:
        rows = connection.execute(
            text(f"""
                SELECT
                    MAX(w.UsageID) AS UsageID,
                    p.ParticipantID,
                    p.SessionID,
                    p.FarmerID,
                    farmer.FullName AS FarmerName,
                    s.SessionTitle,
                    s.SessionStatus,
                    t.Title AS TubewellTitle,
                    a.StartTime,
                    a.EndTime,
                    t.HourlyRate,
                    MAX(w.UsageDate) AS UsageDate,
                    MAX(w.CreatedAt) AS CreatedAt,
                    MAX(w.Notes) AS Notes,
                    SUM(w.ActualMinutes) AS ActualMinutes,
                    SUM(w.ActualWaterM3) AS ActualWaterM3,
                    p.AllocatedMinutes,
                    CASE
                        WHEN SUM(w.ActualMinutes) > p.AllocatedMinutes
                        THEN SUM(w.ActualMinutes) - p.AllocatedMinutes
                        ELSE 0
                    END AS OvertimeMinutes,
                    COUNT(w.UsageID) AS ReportCount,
                    CASE
                        WHEN COUNT(w.UsageID) = 0
                             AND p.ParticipantStatus = 'Joined'
                        THEN 'Awaiting Allocation'
                        WHEN COUNT(w.UsageID) = 0
                             AND p.ParticipantStatus = 'Completed'
                        THEN 'Completed - No Usage Recorded'
                        WHEN COUNT(w.UsageID) = 0 THEN 'Awaiting Report'
                        WHEN p.ParticipantStatus = 'Completed' THEN 'Confirmed'
                        ELSE 'Awaiting Confirmation'
                    END AS SubmissionStatus,
                    p.FixedCostShare,
                    p.VariableCostShare,
                    p.ParticipantStatus
                FROM dbo.SharedWaterParticipants p
                INNER JOIN dbo.SharedWaterSessions s
                    ON s.SessionID = p.SessionID
                INNER JOIN dbo.AppUsers farmer
                    ON farmer.UserID = p.FarmerID
                INNER JOIN dbo.AvailabilitySlots a
                    ON a.SlotID = s.SlotID
                INNER JOIN dbo.Tubewells t
                    ON t.TubewellID = a.TubewellID
                LEFT JOIN dbo.WaterUsageRecords w
                    ON w.ParticipantID = p.ParticipantID
                WHERE {where_clause}
                  AND p.ParticipantStatus IN ('Joined', 'Allocated', 'Completed')
                GROUP BY
                    p.ParticipantID,
                    p.SessionID,
                    p.FarmerID,
                    farmer.FullName,
                    s.SessionTitle,
                    s.SessionStatus,
                    t.Title,
                    a.StartTime,
                    a.EndTime,
                    t.HourlyRate,
                    p.AllocatedMinutes,
                    p.TurnOrder,
                    p.ParticipantStatus,
                    p.FixedCostShare,
                    p.VariableCostShare
                ORDER BY MAX(w.UsageDate) DESC, p.SessionID DESC, p.TurnOrder
            """),
            {"user_id": current_user["user_id"]}
        ).mappings().all()

    turns = [dict(row) for row in rows]
    usage = [turn for turn in turns if turn["ActualMinutes"] is not None]

    return {
        "count": len(usage),
        "usage": usage,
        "turns": turns,
    }


# ==========================================================
# PAANIPACT FAIRTURN + FAIRCOST IMPLEMENTATION
# ==========================================================

class WaterUsageCreate(BaseModel):
    actual_minutes: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    usage_date: date = Field(default_factory=date.today)
    actual_water_m3: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=12,
        decimal_places=3
    )
    notes: str | None = Field(default=None, max_length=500)


def _get_owned_shared_session(connection, session_id, owner_id, lock=False):
    lock_clause = " WITH (UPDLOCK, HOLDLOCK)" if lock else ""

    return connection.execute(
        text(f"""
            SELECT
                s.SessionID,
                s.SlotID,
                s.OwnerID,
                s.FixedCostTotal,
                s.VariableCostTotal,
                s.SessionStatus,
                s.CompletedAt,
                a.StartTime,
                a.EndTime,
                t.HourlyRate
            FROM dbo.SharedWaterSessions s{lock_clause}
            INNER JOIN dbo.AvailabilitySlots a
                ON a.SlotID = s.SlotID
            INNER JOIN dbo.Tubewells t
                ON t.TubewellID = a.TubewellID
            WHERE s.SessionID = :session_id
              AND s.OwnerID = :owner_id
        """),
        {
            "session_id": session_id,
            "owner_id": owner_id
        }
    ).mappings().first()


def _get_session_participants(connection, session_id):
    rows = connection.execute(
        text("""
            SELECT
                p.ParticipantID,
                p.SessionID,
                p.FarmerID,
                p.RequestedMinutes,
                p.AllocatedMinutes,
                p.PriorityScore,
                p.PriorityWeight,
                p.TurnOrder,
                p.FixedCostShare,
                p.VariableCostShare,
                p.ParticipantStatus,
                p.JoinedAt,
                u.FullName AS FarmerName
            FROM dbo.SharedWaterParticipants p
            INNER JOIN dbo.AppUsers u
                ON u.UserID = p.FarmerID
            WHERE p.SessionID = :session_id
              AND p.ParticipantStatus IN ('Joined', 'Allocated')
            ORDER BY p.JoinedAt, p.ParticipantID
        """),
        {"session_id": session_id}
    ).mappings().all()

    return [dict(row) for row in rows]


def _get_actual_water_totals(connection, session_id):
    rows = connection.execute(
        text("""
            SELECT
                p.ParticipantID,
                SUM(w.ActualWaterM3) AS ActualWaterM3
            FROM dbo.SharedWaterParticipants p
            LEFT JOIN dbo.WaterUsageRecords w
                ON w.ParticipantID = p.ParticipantID
            WHERE p.SessionID = :session_id
            GROUP BY p.ParticipantID
        """),
        {"session_id": session_id}
    ).mappings().all()

    return {
        int(row["ParticipantID"]): (
            Decimal(str(row["ActualWaterM3"]))
            if row["ActualWaterM3"] is not None else None
        )
        for row in rows
    }


def _get_actual_minute_totals(connection, session_id):
    rows = connection.execute(
        text("""
            SELECT
                p.ParticipantID,
                SUM(w.ActualMinutes) AS ActualMinutes
            FROM dbo.SharedWaterParticipants p
            LEFT JOIN dbo.WaterUsageRecords w
                ON w.ParticipantID = p.ParticipantID
            WHERE p.SessionID = :session_id
            GROUP BY p.ParticipantID
        """),
        {"session_id": session_id}
    ).mappings().all()

    return {
        int(row["ParticipantID"]): (
            Decimal(str(row["ActualMinutes"]))
            if row["ActualMinutes"] is not None else None
        )
        for row in rows
    }


def _persist_completed_session_costs(connection, session_id):
    session = connection.execute(
        text("""
            SELECT
                s.OwnerID,
                s.FixedCostTotal,
                s.VariableCostTotal,
                s.SessionStatus,
                t.HourlyRate
            FROM dbo.SharedWaterSessions s WITH (UPDLOCK, HOLDLOCK)
            INNER JOIN dbo.AvailabilitySlots a
                ON a.SlotID = s.SlotID
            INNER JOIN dbo.Tubewells t
                ON t.TubewellID = a.TubewellID
            WHERE s.SessionID = :session_id
              AND LOWER(LTRIM(RTRIM(s.SessionStatus))) = 'completed'
        """),
        {"session_id": session_id}
    ).mappings().first()

    if not session:
        return False

    participants = connection.execute(
        text("""
            SELECT
                p.ParticipantID,
                p.AllocatedMinutes,
                p.FixedCostShare,
                p.VariableCostShare,
                p.ParticipantStatus
            FROM dbo.SharedWaterParticipants p WITH (UPDLOCK, HOLDLOCK)
            WHERE p.SessionID = :session_id
              AND p.ParticipantStatus IN ('Allocated', 'Completed')
            ORDER BY p.TurnOrder, p.JoinedAt, p.ParticipantID
        """),
        {"session_id": session_id}
    ).mappings().all()
    participants = [dict(row) for row in participants]

    if not participants or any(
        participant["ParticipantStatus"] != "Completed"
        or participant["AllocatedMinutes"] is None
        for participant in participants
    ):
        return False

    actual_minutes = _get_actual_minute_totals(connection, session_id)
    if any(actual_minutes.get(int(p["ParticipantID"])) is None for p in participants):
        return False

    cost_results, _ = calculate_cost_shares(
        participants,
        session["FixedCostTotal"],
        session["VariableCostTotal"],
        _get_actual_water_totals(connection, session_id),
        actual_minutes,
        session["HourlyRate"],
    )

    for participant in participants:
        participant_id = int(participant["ParticipantID"])
        cost = cost_results[participant_id]
        if (
            participant["FixedCostShare"] is None
            or Decimal(str(participant["FixedCostShare"])) != cost["fixed_cost_share"]
            or participant["VariableCostShare"] is None
            or Decimal(str(participant["VariableCostShare"])) != cost["variable_cost_share"]
        ):
            connection.execute(
                text("""
                    UPDATE dbo.SharedWaterParticipants
                    SET
                        FixedCostShare = :fixed_cost,
                        VariableCostShare = :variable_cost
                    WHERE ParticipantID = :participant_id
                      AND SessionID = :session_id
                      AND ParticipantStatus = 'Completed'
                """),
                {
                    "fixed_cost": cost["fixed_cost_share"],
                    "variable_cost": cost["variable_cost_share"],
                    "participant_id": participant_id,
                    "session_id": session_id,
                }
            )

    return True


# ----------------------------------------------------------
# 7. OWNER CALCULATES FAIRTURN + FAIRCOST
# ----------------------------------------------------------

@router.post("/sessions/{session_id}/allocate")
def allocate_shared_session(
    session_id: int,
    current_user: dict = Depends(get_current_user)
):
    require_role(current_user, "Owner")

    with engine.begin() as connection:

        session = _get_owned_shared_session(
            connection,
            session_id,
            current_user["user_id"],
            lock=True
        )

        if not session:
            raise HTTPException(
                status_code=404,
                detail="Shared session not found"
            )

        if session["SessionStatus"] != "Open":
            raise HTTPException(
                status_code=409,
                detail="Only an Open session can be allocated"
            )

        slot_minutes = Decimal(
            str(
                (session["EndTime"] - session["StartTime"])
                .total_seconds() / 60
            )
        )

        if slot_minutes <= 0:
            raise HTTPException(
                status_code=400,
                detail="Availability slot has invalid duration"
            )

        participants = _get_session_participants(
            connection,
            session_id
        )

        if not participants:
            raise HTTPException(
                status_code=400,
                detail="At least one farmer must join before allocation"
            )

        # 1. Calculate each farmer's crop urgency.
        assessments = {}

        for participant in participants:
            farmer_id = participant["FarmerID"]

            assessment = get_farmer_water_urgency(
                connection,
                farmer_id
            )

            assessments[participant["ParticipantID"]] = assessment

            participant["PriorityScore"] = Decimal(
                str(assessment["urgency_score"])
            )
            participant["PriorityWeight"] = Decimal(
                str(assessment["priority_weight"])
            )

        # 2. Calculate capacity-aware allocation.
        allocations = allocate_fair_turn(
            participants,
            slot_minutes
        )

        # 3. Establish turn order: urgency first, join time as tie-break.
        ordered = build_turn_order(participants)

        turn_orders = {
            participant["ParticipantID"]: index
            for index, participant in enumerate(ordered, start=1)
        }

        # 4. Initial cost allocation uses allocated minutes.
        for participant in participants:
            participant["AllocatedMinutes"] = allocations[
                participant["ParticipantID"]
            ]

        cost_results, cost_basis = calculate_cost_shares(
            participants,
            session["FixedCostTotal"],
            session["VariableCostTotal"]
        )

        total_allocated = sum(
            allocations.values(),
            Decimal("0")
        )

        if total_allocated > slot_minutes:
            raise HTTPException(
                status_code=500,
                detail="Allocation safety check failed: slot capacity exceeded"
            )

        # 5. Persist allocation results atomically.
        for participant in participants:
            participant_id = participant["ParticipantID"]
            assessment = assessments[participant_id]
            cost = cost_results[participant_id]

            connection.execute(
                text("""
                    UPDATE dbo.SharedWaterParticipants
                    SET
                        PriorityScore = :priority_score,
                        PriorityWeight = :priority_weight,
                        TurnOrder = :turn_order,
                        AllocatedMinutes = :allocated_minutes,
                        FixedCostShare = :fixed_cost,
                        VariableCostShare = :variable_cost,
                        ParticipantStatus = 'Allocated'
                    WHERE ParticipantID = :participant_id
                      AND SessionID = :session_id
                      AND ParticipantStatus = 'Joined'
                """),
                {
                    "priority_score": assessment["urgency_score"],
                    "priority_weight": assessment["priority_weight"],
                    "turn_order": turn_orders[participant_id],
                    "allocated_minutes": allocations[participant_id],
                    "fixed_cost": cost["fixed_cost_share"],
                    "variable_cost": cost["variable_cost_share"],
                    "participant_id": participant_id,
                    "session_id": session_id,
                }
            )

        connection.execute(
            text("""
                UPDATE dbo.SharedWaterSessions
                SET
                    SessionStatus = 'Allocated',
                    UpdatedAt = SYSUTCDATETIME()
                WHERE SessionID = :session_id
                  AND OwnerID = :owner_id
                  AND SessionStatus = 'Open'
            """),
            {
                "session_id": session_id,
                "owner_id": current_user["user_id"]
            }
        )

        report = []

        for participant in ordered:
            participant_id = participant["ParticipantID"]
            assessment = assessments[participant_id]
            cost = cost_results[participant_id]

            report.append({
                "participant_id": participant_id,
                "farmer_id": participant["FarmerID"],
                "farmer_name": participant["FarmerName"],
                "requested_minutes": float(participant["RequestedMinutes"]),
                "allocated_minutes": float(allocations[participant_id]),
                "priority_score": assessment["urgency_score"],
                "priority_weight": assessment["priority_weight"],
                "turn_order": turn_orders[participant_id],
                "crop_assessment": assessment,
                "reasons": [assessment["reason"]],
                "fixed_cost_share": float(cost["fixed_cost_share"]),
                "variable_cost_share": float(cost["variable_cost_share"]),
                "total_cost_share": float(cost["total_cost_share"]),
            })

    return {
        "message": "FairTurn and FairCost allocation completed",
        "session_id": session_id,
        "session_status": "Allocated",
        "available_slot_minutes": float(slot_minutes),
        "total_allocated_minutes": float(total_allocated),
        "unused_minutes": float(slot_minutes - total_allocated),
        "allocation_method": "AquaCrop urgency weighted progressive filling",
        "cost_method": {
            "fixed_cost": "Allocated-minute proportional",
            "variable_cost": cost_basis,
        },
        "participants": report,
    }


# ----------------------------------------------------------
# 8. OWNER / PARTICIPANT VIEWS ALLOCATION REPORT
# ----------------------------------------------------------

@router.get("/sessions/{session_id}/allocation")
def get_shared_allocation(
    session_id: int,
    current_user: dict = Depends(get_current_user)
):
    with engine.connect() as connection:

        session = connection.execute(
            text("""
                SELECT
                    s.SessionID,
                    s.OwnerID,
                    s.SessionStatus,
                    s.FixedCostTotal,
                    s.VariableCostTotal,
                    a.StartTime,
                    a.EndTime
                FROM dbo.SharedWaterSessions s
                INNER JOIN dbo.AvailabilitySlots a
                    ON a.SlotID = s.SlotID
                WHERE s.SessionID = :session_id
            """),
            {"session_id": session_id}
        ).mappings().first()

        if not session:
            raise HTTPException(
                status_code=404,
                detail="Shared session not found"
            )

        is_owner = session["OwnerID"] == current_user["user_id"]

        participant_access = connection.execute(
            text("""
                SELECT ParticipantID
                FROM dbo.SharedWaterParticipants
                WHERE SessionID = :session_id
                  AND FarmerID = :farmer_id
                  AND ParticipantStatus IN ('Allocated', 'Completed')
            """),
            {
                "session_id": session_id,
                "farmer_id": current_user["user_id"]
            }
        ).first()

        if not is_owner and not participant_access:
            raise HTTPException(
                status_code=403,
                detail="You are not authorized to view this allocation"
            )

        rows = connection.execute(
            text("""
                SELECT
                    p.ParticipantID,
                    p.FarmerID,
                    u.FullName AS FarmerName,
                    p.RequestedMinutes,
                    p.AllocatedMinutes,
                    p.PriorityScore,
                    p.PriorityWeight,
                    p.TurnOrder,
                    p.FixedCostShare,
                    p.VariableCostShare,
                    p.ParticipantStatus,
                    (
                        SELECT SUM(w.ActualMinutes)
                        FROM dbo.WaterUsageRecords w
                        WHERE w.ParticipantID = p.ParticipantID
                    ) AS ActualMinutes,
                    (
                        SELECT SUM(w.ActualWaterM3)
                        FROM dbo.WaterUsageRecords w
                        WHERE w.ParticipantID = p.ParticipantID
                    ) AS ActualWaterM3
                FROM dbo.SharedWaterParticipants p
                INNER JOIN dbo.AppUsers u
                    ON u.UserID = p.FarmerID
                WHERE p.SessionID = :session_id
                  AND p.ParticipantStatus IN ('Allocated', 'Completed')
                ORDER BY p.TurnOrder, p.JoinedAt
            """),
            {"session_id": session_id}
        ).mappings().all()

        participants = [dict(row) for row in rows]

        slot_minutes = Decimal(
            str(
                (session["EndTime"] - session["StartTime"])
                .total_seconds() / 60
            )
        )

        actual_water = _get_actual_water_totals(connection, session_id)
        variable_cost_basis = (
            "actual_water_m3"
            if participants and all(
                actual_water.get(int(p["ParticipantID"])) is not None
                for p in participants
            )
            else "allocated_minutes_fallback"
        )

        participant_reports = []
        cursor = session["StartTime"]
        for participant in participants:
            start_time = cursor
            allocated_minutes = Decimal(str(participant["AllocatedMinutes"] or 0))
            end_time = start_time + timedelta(seconds=float(allocated_minutes * 60))
            cursor = end_time

            if is_owner or str(participant["FarmerID"]) == str(current_user["user_id"]):
                assessment = get_farmer_water_urgency(
                    connection,
                    participant["FarmerID"]
                )
                participant_reports.append({
                    **participant,
                    "scheduled_start_time": start_time,
                    "scheduled_end_time": end_time,
                    "reasons": [assessment["reason"]],
                })

    allocated = sum(
        (
            Decimal(str(p["AllocatedMinutes"] or 0))
            for p in participants
        ),
        Decimal("0")
    )

    return {
        "session_id": session_id,
        "session_status": session["SessionStatus"],
        "available_slot_minutes": float(slot_minutes),
        "total_allocated_minutes": float(allocated),
        "unused_minutes": float(slot_minutes - allocated),
        "fixed_cost_total": float(session["FixedCostTotal"]),
        "variable_cost_total": float(session["VariableCostTotal"]),
        "cost_method": {
            "fixed_cost": "Allocated-minute proportional",
            "variable_cost": variable_cost_basis,
        },
        "participants": participant_reports,
    }


# ----------------------------------------------------------
# 9. FARMER SUBMITS ACTUAL WATER USAGE
# ----------------------------------------------------------

@router.post("/participants/{participant_id}/usage", status_code=201)
def record_actual_water_usage(
    participant_id: int,
    data: WaterUsageCreate,
    current_user: dict = Depends(get_current_user)
):
    require_role(current_user, "Farmer")

    with engine.begin() as connection:

        participant = connection.execute(
            text("""
                SELECT
                    p.ParticipantID,
                    p.SessionID,
                    p.FarmerID,
                    p.AllocatedMinutes,
                    p.ParticipantStatus,
                    s.OwnerID,
                    s.SessionStatus
                FROM dbo.SharedWaterParticipants p WITH (UPDLOCK, HOLDLOCK)
                INNER JOIN dbo.SharedWaterSessions s WITH (UPDLOCK, HOLDLOCK)
                    ON s.SessionID = p.SessionID
                WHERE p.ParticipantID = :participant_id
            """),
            {"participant_id": participant_id}
        ).mappings().first()

        if not participant:
            raise HTTPException(
                status_code=404,
                detail="Participant not found"
            )

        if participant["FarmerID"] != current_user["user_id"]:
            raise HTTPException(
                status_code=403,
                detail="You can only report usage for your own turn"
            )

        if participant["SessionStatus"] not in ("Allocated", "InProgress"):
            raise HTTPException(
                status_code=409,
                detail="Usage can only be reported for an active allocated session"
            )

        if participant["ParticipantStatus"] != "Allocated":
            raise HTTPException(
                status_code=409,
                detail="This turn is not available for a new usage report"
            )

        allocated_minutes = participant["AllocatedMinutes"]
        if allocated_minutes is None or Decimal(str(allocated_minutes)) <= 0:
            raise HTTPException(
                status_code=400,
                detail="Participant has no allocated minutes"
            )

        existing_report = connection.execute(
            text("""
                SELECT TOP 1 UsageID
                FROM dbo.WaterUsageRecords WITH (UPDLOCK, HOLDLOCK)
                WHERE ParticipantID = :participant_id
                ORDER BY UsageID
            """),
            {"participant_id": participant_id}
        ).first()

        if existing_report:
            raise HTTPException(
                status_code=409,
                detail="A usage report has already been submitted for this turn"
            )

        overtime_minutes = max(
            Decimal("0"),
            data.actual_minutes - Decimal(str(allocated_minutes))
        )
        usage_id = connection.execute(
            text("""
                INSERT INTO dbo.WaterUsageRecords
                (
                    ParticipantID,
                    ActualMinutes,
                    ActualWaterM3,
                    UsageDate,
                    Notes
                )
                OUTPUT INSERTED.UsageID
                VALUES
                (
                    :participant_id,
                    :actual_minutes,
                    :actual_water,
                    :usage_date,
                    :notes
                )
            """),
            {
                "participant_id": participant_id,
                "actual_minutes": data.actual_minutes,
                "actual_water": data.actual_water_m3,
                "usage_date": datetime.combine(
                    data.usage_date,
                    datetime.min.time()
                ),
                "notes": data.notes,
            }
        ).scalar_one()

    return {
        "message": "Usage report submitted successfully; waiting for Owner confirmation",
        "usage_id": usage_id,
        "participant_id": participant_id,
        "actual_minutes": data.actual_minutes,
        "actual_water_m3": data.actual_water_m3,
        "allocated_minutes": allocated_minutes,
        "overtime_minutes": overtime_minutes,
        "submission_status": "Awaiting Confirmation",
    }


def _finalize_shared_session_if_confirmed(connection, session_id, owner_id):
    session = _get_owned_shared_session(
        connection,
        session_id,
        owner_id,
        lock=True
    )

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Shared session not found"
        )

    if session["SessionStatus"] not in ("Allocated", "InProgress"):
        raise HTTPException(
            status_code=409,
            detail="Only an active allocated session can be completed"
        )

    participants = connection.execute(
        text("""
            SELECT
                p.ParticipantID,
                p.SessionID,
                p.FarmerID,
                p.RequestedMinutes,
                p.AllocatedMinutes,
                p.PriorityScore,
                p.PriorityWeight,
                p.TurnOrder,
                p.FixedCostShare,
                p.VariableCostShare,
                p.ParticipantStatus,
                p.JoinedAt,
                u.FullName AS FarmerName
            FROM dbo.SharedWaterParticipants p
            INNER JOIN dbo.AppUsers u
                ON u.UserID = p.FarmerID
            WHERE p.SessionID = :session_id
              AND p.ParticipantStatus IN ('Joined', 'Allocated', 'Completed')
            ORDER BY p.TurnOrder, p.JoinedAt, p.ParticipantID
        """),
        {"session_id": session_id}
    ).mappings().all()

    participants = [dict(row) for row in participants]
    if not participants:
        raise HTTPException(
            status_code=400,
            detail="No allocated participants found"
        )

    if any(p["ParticipantStatus"] != "Completed" for p in participants):
        return None

    actual_water = _get_actual_water_totals(connection, session_id)
    actual_minutes = _get_actual_minute_totals(connection, session_id)
    cost_results, variable_basis = calculate_cost_shares(
        participants,
        session["FixedCostTotal"],
        session["VariableCostTotal"],
        actual_water,
        actual_minutes,
        session["HourlyRate"],
    )

    for participant in participants:
        participant_id = participant["ParticipantID"]
        cost = cost_results[participant_id]
        connection.execute(
            text("""
                UPDATE dbo.SharedWaterParticipants
                SET
                    FixedCostShare = :fixed_cost,
                    VariableCostShare = :variable_cost
                WHERE ParticipantID = :participant_id
                  AND SessionID = :session_id
                  AND ParticipantStatus = 'Completed'
            """),
            {
                "fixed_cost": cost["fixed_cost_share"],
                "variable_cost": cost["variable_cost_share"],
                "participant_id": participant_id,
                "session_id": session_id,
            }
        )

    connection.execute(
        text("""
            UPDATE dbo.SharedWaterSessions
            SET
                SessionStatus = 'Completed',
                CompletedAt = SYSUTCDATETIME(),
                UpdatedAt = SYSUTCDATETIME()
            WHERE SessionID = :session_id
              AND OwnerID = :owner_id
              AND SessionStatus IN ('Allocated', 'InProgress')
        """),
        {
            "session_id": session_id,
            "owner_id": owner_id
        }
    )

    return {
        "message": "Shared water session completed successfully",
        "session_id": session_id,
        "session_status": "Completed",
        "final_variable_cost_basis": variable_basis,
        "final_participant_costs": [
            {
                "participant_id": participant["ParticipantID"],
                "fixed_cost_share": float(
                    cost_results[participant["ParticipantID"]]["fixed_cost_share"]
                ),
                "variable_cost_share": float(
                    cost_results[participant["ParticipantID"]]["variable_cost_share"]
                ),
                "total_cost_share": float(
                    cost_results[participant["ParticipantID"]]["total_cost_share"]
                ),
            }
            for participant in participants
        ],
    }


@router.post("/participants/{participant_id}/usage/confirm")
def confirm_actual_water_usage(
    participant_id: int,
    current_user: dict = Depends(get_current_user)
):
    require_role(current_user, "Owner")

    with engine.begin() as connection:
        participant = connection.execute(
            text("""
                SELECT
                    p.ParticipantID,
                    p.SessionID,
                    p.ParticipantStatus,
                    s.OwnerID,
                    s.SessionStatus
                FROM dbo.SharedWaterParticipants p WITH (UPDLOCK, HOLDLOCK)
                INNER JOIN dbo.SharedWaterSessions s WITH (UPDLOCK, HOLDLOCK)
                    ON s.SessionID = p.SessionID
                WHERE p.ParticipantID = :participant_id
            """),
            {"participant_id": participant_id}
        ).mappings().first()

        if not participant:
            raise HTTPException(
                status_code=404,
                detail="Participant not found"
            )

        if participant["OwnerID"] != current_user["user_id"]:
            raise HTTPException(
                status_code=403,
                detail="You do not own this shared session"
            )

        if participant["SessionStatus"] not in ("Allocated", "InProgress"):
            raise HTTPException(
                status_code=409,
                detail="Usage can only be confirmed for an active allocated session"
            )

        if participant["ParticipantStatus"] != "Allocated":
            raise HTTPException(
                status_code=409,
                detail="This turn is already confirmed or is not allocated"
            )

        report = connection.execute(
            text("""
                SELECT
                    COUNT(*) AS ReportCount,
                    SUM(ActualMinutes) AS ActualMinutes,
                    SUM(ActualWaterM3) AS ActualWaterM3,
                    MAX(UsageDate) AS UsageDate
                FROM dbo.WaterUsageRecords
                WHERE ParticipantID = :participant_id
            """),
            {"participant_id": participant_id}
        ).mappings().one()

        if report["ReportCount"] == 0:
            raise HTTPException(
                status_code=409,
                detail="The farmer has not submitted a usage report for this turn"
            )

        connection.execute(
            text("""
                UPDATE dbo.SharedWaterParticipants
                SET ParticipantStatus = 'Completed'
                WHERE ParticipantID = :participant_id
                  AND SessionID = :session_id
                  AND ParticipantStatus = 'Allocated'
            """),
            {
                "participant_id": participant_id,
                "session_id": participant["SessionID"],
            }
        )

        finalization = _finalize_shared_session_if_confirmed(
            connection,
            participant["SessionID"],
            current_user["user_id"]
        )

    return {
        "message": "Usage report confirmed successfully",
        "participant_id": participant_id,
        "participant_status": "Completed",
        "actual_minutes": report["ActualMinutes"],
        "actual_water_m3": report["ActualWaterM3"],
        "usage_date": report["UsageDate"],
        "session_status": (
            finalization["session_status"]
            if finalization
            else participant["SessionStatus"]
        ),
        "session_completed": finalization is not None,
    }


# ----------------------------------------------------------
# 10. OWNER CONFIRMS REPORTS AND SESSION COMPLETES AUTOMATICALLY
# ----------------------------------------------------------

@router.post("/sessions/{session_id}/complete")
def complete_shared_session(
    session_id: int,
    current_user: dict = Depends(get_current_user)
):
    require_role(current_user, "Owner")

    with engine.begin() as connection:
        finalization = _finalize_shared_session_if_confirmed(
            connection,
            session_id,
            current_user["user_id"]
        )

        if not finalization:
            raise HTTPException(
                status_code=409,
                detail="Every allocated farmer must submit usage and receive Owner confirmation before completion"
            )

    return finalization


@router.get("/cost-reports")
def get_shared_cost_reports(
    current_user: dict = Depends(get_current_user)
):
    role = current_user.get("role")
    if role not in ("Owner", "Farmer"):
        raise HTTPException(
            status_code=403,
            detail="Only Owners and Farmers can view shared-session FairCost reports"
        )

    user_id = current_user["user_id"]
    access_filter = (
        "s.OwnerID = :user_id"
        if role == "Owner"
        else "p.FarmerID = :user_id"
    )
    report_access_filter = (
        "participant.OwnerID = :user_id"
        if role == "Owner"
        else "participant.FarmerID = :user_id"
    )

    with engine.begin() as connection:
        completed_sessions = connection.execute(
            text(f"""
                SELECT DISTINCT s.SessionID
                FROM dbo.SharedWaterSessions s
                INNER JOIN dbo.SharedWaterParticipants p
                    ON p.SessionID = s.SessionID
                WHERE LOWER(LTRIM(RTRIM(s.SessionStatus))) = 'completed'
                  AND {access_filter}
            """),
            {"user_id": user_id}
        ).scalars().all()

        for session_id in completed_sessions:
            _persist_completed_session_costs(connection, session_id)

        rows = connection.execute(
            text(f"""
                WITH UsageTotals AS (
                    SELECT
                        ParticipantID,
                        SUM(ActualMinutes) AS ActualMinutes,
                        SUM(ActualWaterM3) AS ActualWaterM3
                    FROM dbo.WaterUsageRecords
                    GROUP BY ParticipantID
                ),
                CompletedParticipants AS (
                    SELECT
                        s.SessionID,
                        s.OwnerID,
                        s.SessionTitle,
                        s.FixedCostTotal,
                        s.VariableCostTotal,
                        s.CompletedAt,
                        t.Title AS TubewellTitle,
                        t.HourlyRate,
                        p.ParticipantID,
                        p.FarmerID,
                        farmer.FullName AS FarmerName,
                        p.AllocatedMinutes,
                        p.FixedCostShare,
                        p.VariableCostShare,
                        p.ParticipantStatus,
                        usage.ActualMinutes,
                        usage.ActualWaterM3
                    FROM dbo.SharedWaterSessions s
                    INNER JOIN dbo.AvailabilitySlots a
                        ON a.SlotID = s.SlotID
                    INNER JOIN dbo.Tubewells t
                        ON t.TubewellID = a.TubewellID
                    INNER JOIN dbo.SharedWaterParticipants p
                        ON p.SessionID = s.SessionID
                    INNER JOIN dbo.AppUsers farmer
                        ON farmer.UserID = p.FarmerID
                    LEFT JOIN UsageTotals usage
                        ON usage.ParticipantID = p.ParticipantID
                    WHERE LOWER(LTRIM(RTRIM(s.SessionStatus))) = 'completed'
                      AND LOWER(LTRIM(RTRIM(p.ParticipantStatus))) = 'completed'
                )
                SELECT
                    participant.*,
                    (
                        SELECT COUNT(*)
                        FROM CompletedParticipants member
                        WHERE member.SessionID = participant.SessionID
                    ) AS SessionParticipantCount,
                    (
                        SELECT COUNT(*)
                        FROM CompletedParticipants member
                        WHERE member.SessionID = participant.SessionID
                          AND member.ActualWaterM3 IS NOT NULL
                    ) AS ParticipantsWithWater
                FROM CompletedParticipants participant
                WHERE {report_access_filter}
                ORDER BY participant.CompletedAt DESC,
                         participant.SessionID DESC,
                         participant.ParticipantID
            """),
            {"user_id": user_id}
        ).mappings().all()

    reports_by_session = {}
    for row in rows:
        session_id = int(row["SessionID"])
        report = reports_by_session.get(session_id)
        if report is None:
            fixed_total = Decimal(str(row["FixedCostTotal"]))
            variable_total = Decimal(str(row["VariableCostTotal"]))
            if fixed_total > 0 and variable_total > 0:
                pricing_type = "Fixed + Variable"
            elif fixed_total > 0:
                pricing_type = "Fixed"
            elif variable_total > 0:
                pricing_type = "Variable"
            else:
                pricing_type = "No charge"

            use_water = (
                row["SessionParticipantCount"] > 0
                and row["ParticipantsWithWater"] == row["SessionParticipantCount"]
            )
            report = {
                "id": f"FC-{session_id}",
                "session_id": session_id,
                "session_title": row["SessionTitle"],
                "tubewell_name": row["TubewellTitle"],
                "date": row["CompletedAt"],
                "is_individual": role == "Farmer",
                "pricing_type": pricing_type,
                "status": "Completed",
                "payment_status": None,
                "hourly_rate": float(row["HourlyRate"]),
                "fixed_cost_total": float(fixed_total),
                "variable_cost_total": float(variable_total),
                "session_base_cost": float(fixed_total + variable_total),
                "participant_count": int(row["SessionParticipantCount"]),
                "variable_cost_basis": (
                    "actual_water_m3"
                    if use_water
                    else "allocated_minutes_fallback"
                ),
                "generated_at": row["CompletedAt"],
                "lines": [],
            }
            reports_by_session[session_id] = report

        allocated_minutes = Decimal(str(row["AllocatedMinutes"] or 0))
        actual_minutes = (
            Decimal(str(row["ActualMinutes"]))
            if row["ActualMinutes"] is not None
            else None
        )
        fixed_share = Decimal(str(row["FixedCostShare"] or 0))
        variable_share = Decimal(str(row["VariableCostShare"] or 0))
        payable = fixed_share + variable_share
        if actual_minutes is None:
            overtime_minutes = None
            overtime_cost = None
            base_fixed_share = None
            base_cost = None
        else:
            overtime_minutes, overtime_cost = calculate_overtime_cost(
                allocated_minutes,
                actual_minutes,
                row["HourlyRate"],
            )
            base_fixed_share = fixed_share - overtime_cost
            base_cost = base_fixed_share + variable_share

        report["lines"].append({
            "participant_id": int(row["ParticipantID"]),
            "farmer_id": int(row["FarmerID"]),
            "name": row["FarmerName"],
            "allocated_minutes": float(allocated_minutes),
            "actual_minutes": (
                float(actual_minutes) if actual_minutes is not None else None
            ),
            "overtime_minutes": (
                float(overtime_minutes) if overtime_minutes is not None else None
            ),
            "actual_water_m3": (
                float(row["ActualWaterM3"])
                if row["ActualWaterM3"] is not None
                else None
            ),
            "hourly_rate": float(row["HourlyRate"]),
            "base_cost": float(base_cost) if base_cost is not None else None,
            "fixed_cost": (
                float(base_fixed_share) if base_fixed_share is not None else None
            ),
            "variable_cost": float(variable_share),
            "overtime_cost": (
                float(overtime_cost) if overtime_cost is not None else None
            ),
            "amount": float(payable),
            "payment_status": None,
        })

    reports = []
    for report in reports_by_session.values():
        report["total_cost"] = sum(line["amount"] for line in report["lines"])
        report["session_total_cost"] = report["total_cost"]
        report["total_hours"] = sum(
            line["actual_minutes"] or 0 for line in report["lines"]
        ) / 60
        report["components"] = [
            {
                "label": "Fixed cost",
                "amount": (
                    sum(line["fixed_cost"] for line in report["lines"])
                    if all(line["fixed_cost"] is not None for line in report["lines"])
                    else None
                ),
            },
            {
                "label": "Variable cost",
                "amount": sum(line["variable_cost"] for line in report["lines"]),
            },
            {
                "label": "Overtime",
                "amount": (
                    sum(line["overtime_cost"] for line in report["lines"])
                    if all(line["overtime_cost"] is not None for line in report["lines"])
                    else None
                ),
            },
        ]
        report["formula"] = (
            "Fixed shares use allocated minutes; variable shares use "
            + (
                "recorded water volume"
                if report["variable_cost_basis"] == "actual_water_m3"
                else "allocated minutes because complete water-volume readings were unavailable"
            )
            + "; overtime is charged at the tubewell hourly rate."
        )
        report["hourly_usage_estimate_total"] = None
        report["share_percentages"] = {
            str(line["farmer_id"]): (
                round(line["amount"] / report["total_cost"] * 100, 2)
                if report["total_cost"] > 0
                else 0
            )
            for line in report["lines"]
        }
        reports.append(report)

    return {"count": len(reports), "reports": reports}
