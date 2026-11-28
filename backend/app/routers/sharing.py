from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from decimal import Decimal
from pydantic import BaseModel, Field

from app.services.agricultural_intelligence import get_farmer_water_urgency
from app.services.fairturn_engine import allocate_fair_turn, build_turn_order
from app.services.faircost_engine import calculate_cost_shares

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

            if not slot["IsActive"] or slot["VerificationStatus"] != "Verified":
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
                    s.OwnerID,
                    s.SessionTitle,
                    s.FixedCostTotal,
                    s.VariableCostTotal,
                    s.MaxParticipants,
                    s.SessionStatus,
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
                        AND p.ParticipantStatus IN ('Joined', 'Allocated')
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
                AND t.VerificationStatus = 'Verified'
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
            "requested_minutes": data.requested_minutes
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

        if not is_owner and not is_participant:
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
                    p.AllocatedMinutes,
                    p.PriorityScore,
                    p.PriorityWeight,
                    p.TurnOrder,
                    p.ParticipantStatus
                FROM dbo.SharedWaterParticipants p
                INNER JOIN dbo.AppUsers u
                    ON u.UserID = p.FarmerID
                WHERE p.SessionID = :session_id
                ORDER BY p.TurnOrder, p.JoinedAt
            """),
            {"session_id": session_id}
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
                    s.SessionTitle,
                    s.FixedCostTotal,
                    s.VariableCostTotal,
                    s.MaxParticipants,
                    s.SessionStatus,
                    a.StartTime,
                    a.EndTime,
                    t.Title AS TubewellTitle,
                    (
                        SELECT COUNT(*)
                        FROM dbo.SharedWaterParticipants p
                        WHERE p.SessionID = s.SessionID
                        AND p.ParticipantStatus IN ('Joined', 'Allocated')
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
                    p.RequestedMinutes,
                    p.AllocatedMinutes,
                    p.PriorityScore,
                    p.PriorityWeight,
                    p.TurnOrder,
                    p.ParticipantStatus,
                    s.SessionTitle,
                    s.SessionStatus,
                    s.OwnerID,
                    u.FullName AS OwnerName,
                    a.StartTime,
                    a.EndTime,
                    t.Title AS TubewellTitle,
                    t.Address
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


# ==========================================================
# PAANIPACT FAIRTURN + FAIRCOST IMPLEMENTATION
# ==========================================================

class WaterUsageCreate(BaseModel):
    actual_minutes: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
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
                a.StartTime,
                a.EndTime
            FROM dbo.SharedWaterSessions s{lock_clause}
            INNER JOIN dbo.AvailabilitySlots a
                ON a.SlotID = s.SlotID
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
                    p.ParticipantStatus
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
        "participants": participants,
    }


# ----------------------------------------------------------
# 9. OWNER RECORDS ACTUAL WATER USAGE
# ----------------------------------------------------------

@router.post("/participants/{participant_id}/usage", status_code=201)
def record_actual_water_usage(
    participant_id: int,
    data: WaterUsageCreate,
    current_user: dict = Depends(get_current_user)
):
    require_role(current_user, "Owner")

    with engine.begin() as connection:

        participant = connection.execute(
            text("""
                SELECT
                    p.ParticipantID,
                    p.SessionID,
                    p.AllocatedMinutes,
                    p.ParticipantStatus,
                    s.OwnerID,
                    s.SessionStatus
                FROM dbo.SharedWaterParticipants p
                INNER JOIN dbo.SharedWaterSessions s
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

        if participant["SessionStatus"] != "Allocated":
            raise HTTPException(
                status_code=409,
                detail="Usage can only be recorded for an allocated session"
            )

        if participant["ParticipantStatus"] != "Allocated":
            raise HTTPException(
                status_code=409,
                detail="Participant is not currently allocated"
            )

        if participant["AllocatedMinutes"] is None:
            raise HTTPException(
                status_code=400,
                detail="Participant has no allocated minutes"
            )

        if data.actual_minutes > Decimal(str(participant["AllocatedMinutes"])):
            raise HTTPException(
                status_code=400,
                detail="Actual minutes cannot exceed allocated minutes"
            )

        previously_used = connection.execute(
            text("""
                SELECT COALESCE(SUM(ActualMinutes), 0)
                FROM dbo.WaterUsageRecords
                WHERE ParticipantID = :participant_id
            """),
            {"participant_id": participant_id}
        ).scalar_one()

        if (
            Decimal(str(previously_used)) + data.actual_minutes
            > Decimal(str(participant["AllocatedMinutes"]))
        ):
            raise HTTPException(
                status_code=400,
                detail="Cumulative actual minutes cannot exceed allocated minutes"
            )
        usage_id = connection.execute(
            text("""
                INSERT INTO dbo.WaterUsageRecords
                (
                    ParticipantID,
                    ActualMinutes,
                    ActualWaterM3,
                    Notes
                )
                OUTPUT INSERTED.UsageID
                VALUES
                (
                    :participant_id,
                    :actual_minutes,
                    :actual_water,
                    :notes
                )
            """),
            {
                "participant_id": participant_id,
                "actual_minutes": data.actual_minutes,
                "actual_water": data.actual_water_m3,
                "notes": data.notes,
            }
        ).scalar_one()

    return {
        "message": "Actual water usage recorded successfully",
        "usage_id": usage_id,
        "participant_id": participant_id,
        "actual_minutes": data.actual_minutes,
        "actual_water_m3": data.actual_water_m3,
    }


# ----------------------------------------------------------
# 10. OWNER COMPLETES SESSION + RECONCILES COSTS
# ----------------------------------------------------------

@router.post("/sessions/{session_id}/complete")
def complete_shared_session(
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

        if session["SessionStatus"] != "Allocated":
            raise HTTPException(
                status_code=409,
                detail="Only an Allocated session can be completed"
            )

        participants = _get_session_participants(
            connection,
            session_id
        )

        # Include participants whose status may already be Allocated.
        if not participants:
            rows = connection.execute(
                text("""
                    SELECT
                        ParticipantID,
                        FarmerID,
                        RequestedMinutes,
                        AllocatedMinutes,
                        PriorityScore,
                        PriorityWeight,
                        TurnOrder,
                        FixedCostShare,
                        VariableCostShare,
                        ParticipantStatus,
                        JoinedAt
                    FROM dbo.SharedWaterParticipants
                    WHERE SessionID = :session_id
                      AND ParticipantStatus = 'Allocated'
                """),
                {"session_id": session_id}
            ).mappings().all()
            participants = [dict(row) for row in rows]

        if not participants:
            raise HTTPException(
                status_code=400,
                detail="No allocated participants found"
            )

        actual_water = _get_actual_water_totals(
            connection,
            session_id
        )

        cost_results, variable_basis = calculate_cost_shares(
            participants,
            session["FixedCostTotal"],
            session["VariableCostTotal"],
            actual_water
        )

        for participant in participants:
            participant_id = participant["ParticipantID"]
            cost = cost_results[participant_id]

            connection.execute(
                text("""
                    UPDATE dbo.SharedWaterParticipants
                    SET
                        FixedCostShare = :fixed_cost,
                        VariableCostShare = :variable_cost,
                        ParticipantStatus = 'Completed'
                    WHERE ParticipantID = :participant_id
                      AND SessionID = :session_id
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
                  AND SessionStatus = 'Allocated'
            """),
            {
                "session_id": session_id,
                "owner_id": current_user["user_id"]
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


