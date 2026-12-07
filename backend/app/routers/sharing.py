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
                        a.slotid,
                        a.tubewellid,
                        a.starttime,
                        a.endtime,
                        a.isavailable,
                        t.ownerid,
                        t.isactive,
                        t.verificationstatus
                    FROM availabilityslots AS a
                    INNER JOIN tubewells AS t
                          ON t.tubewellid = a.tubewellid
                    WHERE a.slotid = :slot_id
                    FOR UPDATE OF a
                """),
                {"slot_id": data.slot_id}
            ).mappings().first()

            if not slot:
                raise HTTPException(
                    status_code=404,
                    detail="Availability slot not found"
                )

            if slot["ownerid"] != current_user["user_id"]:
                raise HTTPException(
                    status_code=403,
                    detail="You do not own this tubewell"
                )

            if not slot["isactive"]:
                raise HTTPException(
                    status_code=400,
                    detail="Tubewell is inactive or not verified"
                )

            if not slot["isavailable"]:
                raise HTTPException(
                    status_code=409,
                    detail="This slot is not available"
                )

            # Prevent conflict with active normal bookings
            active_booking = connection.execute(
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

            if active_booking:
                raise HTTPException(
                    status_code=409,
                    detail="This slot already has an active booking"
                )

            # Create shared session
            result = connection.execute(
                text("""
                    INSERT INTO sharedwatersessions
                    (
                        slotid,
                        ownerid,
                        sessiontitle,
                        fixedcosttotal,
                        variablecosttotal,
                        maxparticipants,
                        sessionstatus
                    )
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
                    RETURNING sessionid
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
                    UPDATE availabilityslots
                    SET isavailable = FALSE
                    WHERE slotid = :slot_id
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
                    s.sessionid,
                    s.slotid,
                    a.tubewellid,
                    s.ownerid,
                    s.sessiontitle,
                    s.fixedcosttotal,
                    s.variablecosttotal,
                    s.maxparticipants,
                    s.sessionstatus,
                    s.completedat,
                    a.starttime,
                    a.endtime,
                    t.title AS tubewelltitle,
                    t.address,
                    t.latitude,
                    t.longitude,
                    t.hourlyrate,
                    u.fullname AS ownername,
                    (
                        SELECT COUNT(*)
                        FROM sharedwaterparticipants p
                        WHERE p.sessionid = s.sessionid
                        AND p.participantstatus IN ('Joined', 'Allocated', 'Completed')
                    ) AS participantcount
                FROM sharedwatersessions s
                INNER JOIN availabilityslots a
                    ON a.slotid = s.slotid
                INNER JOIN tubewells t
                    ON t.tubewellid = a.tubewellid
                INNER JOIN appusers u
                    ON u.userid = s.ownerid
                WHERE s.sessionstatus = 'Open'
                AND t.isactive = TRUE
                ORDER BY a.starttime ASC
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
                        sessionid,
                        ownerid,
                        maxparticipants,
                        sessionstatus
                    FROM sharedwatersessions
                    WHERE sessionid = :session_id
                    FOR UPDATE
                """),
                {"session_id": session_id}
            ).mappings().first()

            if not session:
                raise HTTPException(
                    status_code=404,
                    detail="Shared session not found"
                )

            if session["sessionstatus"] != "Open":
                raise HTTPException(
                    status_code=400,
                    detail="This session is no longer open"
                )

            if session["ownerid"] == current_user["user_id"]:
                raise HTTPException(
                    status_code=400,
                    detail="Owner cannot join their own session"
                )

            existing = connection.execute(
                text("""
                    SELECT participantid
                    FROM sharedwaterparticipants
                    WHERE sessionid = :session_id
                    AND farmerid = :farmer_id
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
                    FROM sharedwaterparticipants
                    WHERE sessionid = :session_id
                    AND participantstatus IN ('Joined', 'Allocated')
                """),
                {"session_id": session_id}
            ).scalar_one()

            if count >= session["maxparticipants"]:
                raise HTTPException(
                    status_code=409,
                    detail="Session has reached maximum participants"
                )

            if data.crop_profile_id is not None:
                crop_profile = connection.execute(
                    text("""
                        SELECT cropprofileid
                        FROM farmercropprofiles
                        WHERE cropprofileid = :profile_id
                          AND farmerid = :farmer_id
                          AND isactive = TRUE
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
                    INSERT INTO sharedwaterparticipants
                    (
                        sessionid,
                        farmerid,
                        requestedminutes,
                        participantstatus
                    )
                    VALUES
                    (
                        :session_id,
                        :farmer_id,
                        :requested_minutes,
                        'Joined'
                    )
                    RETURNING participantid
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
                    s.sessionid,
                    s.slotid,
                    s.ownerid,
                    s.sessiontitle,
                    s.fixedcosttotal,
                    s.variablecosttotal,
                    s.maxparticipants,
                    s.sessionstatus,
                    s.completedat,
                    a.starttime,
                    a.endtime,
                    t.title AS tubewelltitle,
                    t.hourlyrate
                FROM sharedwatersessions s
                INNER JOIN availabilityslots a
                    ON a.slotid = s.slotid
                INNER JOIN tubewells t
                    ON t.tubewellid = a.tubewellid
                WHERE s.sessionid = :session_id
            """),
            {"session_id": session_id}
        ).mappings().first()

        if not session:
            raise HTTPException(
                status_code=404,
                detail="Session not found"
            )

        is_owner = session["ownerid"] == current_user["user_id"]

        is_participant = connection.execute(
            text("""
                SELECT participantid
                FROM sharedwaterparticipants
                WHERE sessionid = :session_id
                AND farmerid = :farmer_id
                AND participantstatus IN ('Joined', 'Allocated', 'Completed')
            """),
            {
                "session_id": session_id,
                "farmer_id": current_user["user_id"]
            }
        ).first()

        is_open_farmer = (
            current_user.get("role") == "Farmer"
            and session["sessionstatus"] == "Open"
        )

        if not is_owner and not is_participant and not is_open_farmer:
            raise HTTPException(
                status_code=403,
                detail="You are not authorized to view this session"
            )

        participants = connection.execute(
            text("""
                SELECT
                    p.participantid,
                    p.farmerid,
                    u.fullname AS farmername,
                    p.requestedminutes,
                    CASE WHEN :is_owner = 1 OR p.farmerid = :farmer_id THEN p.allocatedminutes END AS allocatedminutes,
                    CASE WHEN :is_owner = 1 OR p.farmerid = :farmer_id THEN p.priorityscore END AS priorityscore,
                    CASE WHEN :is_owner = 1 OR p.farmerid = :farmer_id THEN p.priorityweight END AS priorityweight,
                    CASE WHEN :is_owner = 1 OR p.farmerid = :farmer_id THEN p.turnorder END AS turnorder,
                    p.participantstatus
                FROM sharedwaterparticipants p
                INNER JOIN appusers u
                    ON u.userid = p.farmerid
                WHERE p.sessionid = :session_id
                ORDER BY p.turnorder, p.joinedat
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
                    s.sessionid,
                    s.slotid,
                    a.tubewellid,
                    s.sessiontitle,
                    s.fixedcosttotal,
                    s.variablecosttotal,
                    s.maxparticipants,
                    s.sessionstatus,
                    s.completedat,
                    a.starttime,
                    a.endtime,
                    t.title AS tubewelltitle,
                    (
                        SELECT COUNT(*)
                        FROM sharedwaterparticipants p
                        WHERE p.sessionid = s.sessionid
                        AND p.participantstatus IN ('Joined', 'Allocated', 'Completed')
                    ) AS participantcount
                FROM sharedwatersessions s
                INNER JOIN availabilityslots a
                    ON a.slotid = s.slotid
                INNER JOIN tubewells t
                    ON t.tubewellid = a.tubewellid
                WHERE s.ownerid = :owner_id
                ORDER BY s.createdat DESC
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
                    p.participantid,
                    p.sessionid,
                    p.farmerid,
                    p.requestedminutes,
                    p.allocatedminutes,
                    p.priorityscore,
                    p.priorityweight,
                    p.turnorder,
                    p.fixedcostshare,
                    p.variablecostshare,
                    p.participantstatus,
                    p.joinedat,
                    s.completedat,
                    s.maxparticipants,
                    s.fixedcosttotal,
                    s.variablecosttotal,
                    s.sessiontitle,
                    s.sessionstatus,
                    s.ownerid,
                    u.fullname AS ownername,
                    a.starttime,
                    a.endtime,
                    t.title AS tubewelltitle,
                    t.address,
                    (
                        SELECT COUNT(*)
                        FROM sharedwaterparticipants member
                        WHERE member.sessionid = p.sessionid
                          AND member.participantstatus IN ('Joined', 'Allocated', 'Completed')
                    ) AS participantcount,
                    (
                        SELECT SUM(requested.requestedminutes)
                        FROM sharedwaterparticipants requested
                        WHERE requested.sessionid = p.sessionid
                          AND requested.participantstatus IN ('Joined', 'Allocated', 'Completed')
                    ) AS totalrequestedminutes,
                    (
                        SELECT SUM(previous.allocatedminutes)
                        FROM sharedwaterparticipants previous
                        WHERE previous.sessionid = p.sessionid
                          AND previous.participantstatus IN ('Allocated', 'Completed')
                          AND (
                              previous.turnorder < p.turnorder
                              OR (
                                  previous.turnorder = p.turnorder
                                  AND (
                                      previous.joinedat < p.joinedat
                                      OR (
                                          previous.joinedat = p.joinedat
                                          AND previous.participantid < p.participantid
                                      )
                                  )
                              )
                          )
                    ) AS minutesbeforeturn,
                    (
                        SELECT SUM(w.actualminutes)
                        FROM waterusagerecords w
                        WHERE w.participantid = p.participantid
                    ) AS actualminutes,
                    (
                        SELECT SUM(w.actualwaterm3)
                        FROM waterusagerecords w
                        WHERE w.participantid = p.participantid
                    ) AS actualwaterm3
                FROM sharedwaterparticipants p
                INNER JOIN sharedwatersessions s
                    ON s.sessionid = p.sessionid
                INNER JOIN appusers u
                    ON u.userid = s.ownerid
                INNER JOIN availabilityslots a
                    ON a.slotid = s.slotid
                INNER JOIN tubewells t
                    ON t.tubewellid = a.tubewellid
                WHERE p.farmerid = :farmer_id
                ORDER BY p.joinedat DESC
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
        where_clause = "s.ownerid = :user_id"
    elif role == "Farmer":
        where_clause = "p.farmerid = :user_id"
    else:
        raise HTTPException(
            status_code=403,
            detail="Only Owners and Farmers can view shared-session usage"
        )

    with engine.connect() as connection:
        rows = connection.execute(
            text(f"""
                SELECT
                    MAX(w.usageid) AS usageid,
                    p.participantid,
                    p.sessionid,
                    p.farmerid,
                    farmer.fullname AS farmername,
                    s.sessiontitle,
                    s.sessionstatus,
                    t.title AS tubewelltitle,
                    a.starttime,
                    a.endtime,
                    t.hourlyrate,
                    MAX(w.usagedate) AS usagedate,
                    MAX(w.createdat) AS createdat,
                    MAX(w.notes) AS notes,
                    SUM(w.actualminutes) AS actualminutes,
                    SUM(w.actualwaterm3) AS actualwaterm3,
                    p.allocatedminutes,
                    CASE
                        WHEN SUM(w.actualminutes) > p.allocatedminutes
                        THEN SUM(w.actualminutes) - p.allocatedminutes
                        ELSE 0
                    END AS overtimeminutes,
                    COUNT(w.usageid) AS reportcount,
                    CASE
                        WHEN COUNT(w.usageid) = 0
                             AND p.participantstatus = 'Joined'
                        THEN 'Awaiting Allocation'
                        WHEN COUNT(w.usageid) = 0
                             AND p.participantstatus = 'Completed'
                        THEN 'Completed - No Usage Recorded'
                        WHEN COUNT(w.usageid) = 0 THEN 'Awaiting Report'
                        WHEN p.participantstatus = 'Completed' THEN 'Confirmed'
                        ELSE 'Awaiting Confirmation'
                    END AS submissionstatus,
                    p.fixedcostshare,
                    p.variablecostshare,
                    p.participantstatus
                FROM sharedwaterparticipants p
                INNER JOIN sharedwatersessions s
                    ON s.sessionid = p.sessionid
                INNER JOIN appusers farmer
                    ON farmer.userid = p.farmerid
                INNER JOIN availabilityslots a
                    ON a.slotid = s.slotid
                INNER JOIN tubewells t
                    ON t.tubewellid = a.tubewellid
                LEFT JOIN waterusagerecords w
                    ON w.participantid = p.participantid
                WHERE {where_clause}
                  AND p.participantstatus IN ('Joined', 'Allocated', 'Completed')
                GROUP BY
                    p.participantid,
                    p.sessionid,
                    p.farmerid,
                    farmer.fullname,
                    s.sessiontitle,
                    s.sessionstatus,
                    t.title,
                    a.starttime,
                    a.endtime,
                    t.hourlyrate,
                    p.allocatedminutes,
                    p.turnorder,
                    p.participantstatus,
                    p.fixedcostshare,
                    p.variablecostshare
                ORDER BY MAX(w.usagedate) DESC, p.sessionid DESC, p.turnorder
            """),
            {"user_id": current_user["user_id"]}
        ).mappings().all()

    turns = [dict(row) for row in rows]
    usage = [turn for turn in turns if turn["actualminutes"] is not None]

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
    lock_clause = " FOR UPDATE OF s" if lock else ""

    return connection.execute(
        text(f"""
            SELECT
                s.sessionid,
                s.slotid,
                s.ownerid,
                s.fixedcosttotal,
                s.variablecosttotal,
                s.sessionstatus,
                s.completedat,
                a.starttime,
                a.endtime,
                t.hourlyrate
            FROM sharedwatersessions s
            INNER JOIN availabilityslots a
                ON a.slotid = s.slotid
            INNER JOIN tubewells t
                ON t.tubewellid = a.tubewellid
            WHERE s.sessionid = :session_id
              AND s.ownerid = :owner_id
            {lock_clause}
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
                p.participantid,
                p.sessionid,
                p.farmerid,
                p.requestedminutes,
                p.allocatedminutes,
                p.priorityscore,
                p.priorityweight,
                p.turnorder,
                p.fixedcostshare,
                p.variablecostshare,
                p.participantstatus,
                p.joinedat,
                u.fullname AS farmername
            FROM sharedwaterparticipants p
            INNER JOIN appusers u
                ON u.userid = p.farmerid
            WHERE p.sessionid = :session_id
              AND p.participantstatus IN ('Joined', 'Allocated')
            ORDER BY p.joinedat, p.participantid
        """),
        {"session_id": session_id}
    ).mappings().all()

    return [dict(row) for row in rows]


def _get_actual_water_totals(connection, session_id):
    rows = connection.execute(
        text("""
            SELECT
                p.participantid,
                SUM(w.actualwaterm3) AS actualwaterm3
            FROM sharedwaterparticipants p
            LEFT JOIN waterusagerecords w
                ON w.participantid = p.participantid
            WHERE p.sessionid = :session_id
            GROUP BY p.participantid
        """),
        {"session_id": session_id}
    ).mappings().all()

    return {
        int(row["participantid"]): (
            Decimal(str(row["actualwaterm3"]))
            if row["actualwaterm3"] is not None else None
        )
        for row in rows
    }


def _get_actual_minute_totals(connection, session_id):
    rows = connection.execute(
        text("""
            SELECT
                p.participantid,
                SUM(w.actualminutes) AS actualminutes
            FROM sharedwaterparticipants p
            LEFT JOIN waterusagerecords w
                ON w.participantid = p.participantid
            WHERE p.sessionid = :session_id
            GROUP BY p.participantid
        """),
        {"session_id": session_id}
    ).mappings().all()

    return {
        int(row["participantid"]): (
            Decimal(str(row["actualminutes"]))
            if row["actualminutes"] is not None else None
        )
        for row in rows
    }


def _persist_completed_session_costs(connection, session_id):
    session = connection.execute(
        text("""
            SELECT
                s.ownerid,
                s.fixedcosttotal,
                s.variablecosttotal,
                s.sessionstatus,
                t.hourlyrate
            FROM sharedwatersessions s
            INNER JOIN availabilityslots a
                ON a.slotid = s.slotid
            INNER JOIN tubewells t
                ON t.tubewellid = a.tubewellid
            WHERE s.sessionid = :session_id
              AND LOWER(TRIM(s.sessionstatus)) = 'completed'
            FOR UPDATE OF s
        """),
        {"session_id": session_id}
    ).mappings().first()

    if not session:
        return False

    participants = connection.execute(
        text("""
            SELECT
                p.participantid,
                p.allocatedminutes,
                p.fixedcostshare,
                p.variablecostshare,
                p.participantstatus
            FROM sharedwaterparticipants p
            WHERE p.sessionid = :session_id
              AND p.participantstatus IN ('Allocated', 'Completed')
            ORDER BY p.turnorder, p.joinedat, p.participantid
            FOR UPDATE
        """),
        {"session_id": session_id}
    ).mappings().all()
    participants = [dict(row) for row in participants]

    if not participants or any(
        participant["participantstatus"] != "Completed"
        or participant["allocatedminutes"] is None
        for participant in participants
    ):
        return False

    actual_minutes = _get_actual_minute_totals(connection, session_id)
    if any(actual_minutes.get(int(p["participantid"])) is None for p in participants):
        return False

    cost_results, _ = calculate_cost_shares(
        participants,
        session["fixedcosttotal"],
        session["variablecosttotal"],
        _get_actual_water_totals(connection, session_id),
        actual_minutes,
        session["hourlyrate"],
    )

    for participant in participants:
        participant_id = int(participant["participantid"])
        cost = cost_results[participant_id]
        if (
            participant["fixedcostshare"] is None
            or Decimal(str(participant["fixedcostshare"])) != cost["fixed_cost_share"]
            or participant["variablecostshare"] is None
            or Decimal(str(participant["variablecostshare"])) != cost["variable_cost_share"]
        ):
            connection.execute(
                text("""
                    UPDATE sharedwaterparticipants
                    SET
                        fixedcostshare = :fixed_cost,
                        variablecostshare = :variable_cost
                    WHERE participantid = :participant_id
                      AND sessionid = :session_id
                      AND participantstatus = 'Completed'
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

        if session["sessionstatus"] != "Open":
            raise HTTPException(
                status_code=409,
                detail="Only an Open session can be allocated"
            )

        slot_minutes = Decimal(
            str(
                (session["endtime"] - session["starttime"])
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
            farmer_id = participant["farmerid"]

            assessment = get_farmer_water_urgency(
                connection,
                farmer_id
            )

            assessments[participant["participantid"]] = assessment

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
            participant["participantid"]: index
            for index, participant in enumerate(ordered, start=1)
        }

        # 4. Initial cost allocation uses allocated minutes.
        for participant in participants:
            participant["AllocatedMinutes"] = allocations[
                participant["participantid"]
            ]

        cost_results, cost_basis = calculate_cost_shares(
            participants,
            session["fixedcosttotal"],
            session["variablecosttotal"]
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
            participant_id = participant["participantid"]
            assessment = assessments[participant_id]
            cost = cost_results[participant_id]

            connection.execute(
                text("""
                    UPDATE sharedwaterparticipants
                    SET
                        priorityscore = :priority_score,
                        priorityweight = :priority_weight,
                        turnorder = :turn_order,
                        allocatedminutes = :allocated_minutes,
                        fixedcostshare = :fixed_cost,
                        variablecostshare = :variable_cost,
                        participantstatus = 'Allocated'
                    WHERE participantid = :participant_id
                      AND sessionid = :session_id
                      AND participantstatus = 'Joined'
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
                UPDATE sharedwatersessions
                SET
                    sessionstatus = 'Allocated',
                    updatedat = NOW()
                WHERE sessionid = :session_id
                  AND ownerid = :owner_id
                  AND sessionstatus = 'Open'
            """),
            {
                "session_id": session_id,
                "owner_id": current_user["user_id"]
            }
        )

        report = []

        for participant in ordered:
            participant_id = participant["participantid"]
            assessment = assessments[participant_id]
            cost = cost_results[participant_id]

            report.append({
                "participant_id": participant_id,
                "farmer_id": participant["farmerid"],
                "farmer_name": participant["farmername"],
                "requested_minutes": float(participant["requestedminutes"]),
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
                    s.sessionid,
                    s.ownerid,
                    s.sessionstatus,
                    s.fixedcosttotal,
                    s.variablecosttotal,
                    a.starttime,
                    a.endtime
                FROM sharedwatersessions s
                INNER JOIN availabilityslots a
                    ON a.slotid = s.slotid
                WHERE s.sessionid = :session_id
            """),
            {"session_id": session_id}
        ).mappings().first()

        if not session:
            raise HTTPException(
                status_code=404,
                detail="Shared session not found"
            )

        is_owner = session["ownerid"] == current_user["user_id"]

        participant_access = connection.execute(
            text("""
                SELECT participantid
                FROM sharedwaterparticipants
                WHERE sessionid = :session_id
                  AND farmerid = :farmer_id
                  AND participantstatus IN ('Allocated', 'Completed')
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
                    p.participantid,
                    p.farmerid,
                    u.fullname AS farmername,
                    p.requestedminutes,
                    p.allocatedminutes,
                    p.priorityscore,
                    p.priorityweight,
                    p.turnorder,
                    p.fixedcostshare,
                    p.variablecostshare,
                    p.participantstatus,
                    (
                        SELECT SUM(w.actualminutes)
                        FROM waterusagerecords w
                        WHERE w.participantid = p.participantid
                    ) AS actualminutes,
                    (
                        SELECT SUM(w.actualwaterm3)
                        FROM waterusagerecords w
                        WHERE w.participantid = p.participantid
                    ) AS actualwaterm3
                FROM sharedwaterparticipants p
                INNER JOIN appusers u
                    ON u.userid = p.farmerid
                WHERE p.sessionid = :session_id
                  AND p.participantstatus IN ('Allocated', 'Completed')
                ORDER BY p.turnorder, p.joinedat
            """),
            {"session_id": session_id}
        ).mappings().all()

        participants = [dict(row) for row in rows]

        slot_minutes = Decimal(
            str(
                (session["endtime"] - session["starttime"])
                .total_seconds() / 60
            )
        )

        actual_water = _get_actual_water_totals(connection, session_id)
        variable_cost_basis = (
            "actual_water_m3"
            if participants and all(
                actual_water.get(int(p["participantid"])) is not None
                for p in participants
            )
            else "allocated_minutes_fallback"
        )

        participant_reports = []
        cursor = session["starttime"]
        for participant in participants:
            start_time = cursor
            allocated_minutes = Decimal(str(participant["allocatedminutes"] or 0))
            end_time = start_time + timedelta(seconds=float(allocated_minutes * 60))
            cursor = end_time

            if is_owner or str(participant["farmerid"]) == str(current_user["user_id"]):
                assessment = get_farmer_water_urgency(
                    connection,
                    participant["farmerid"]
                )
                participant_reports.append({
                    **participant,
                    "scheduled_start_time": start_time,
                    "scheduled_end_time": end_time,
                    "reasons": [assessment["reason"]],
                })

    allocated = sum(
        (
            Decimal(str(p["allocatedminutes"] or 0))
            for p in participants
        ),
        Decimal("0")
    )

    return {
        "session_id": session_id,
        "session_status": session["sessionstatus"],
        "available_slot_minutes": float(slot_minutes),
        "total_allocated_minutes": float(allocated),
        "unused_minutes": float(slot_minutes - allocated),
        "fixed_cost_total": float(session["fixedcosttotal"]),
        "variable_cost_total": float(session["variablecosttotal"]),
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
                    p.participantid,
                    p.sessionid,
                    p.farmerid,
                    p.allocatedminutes,
                    p.participantstatus,
                    s.ownerid,
                    s.sessionstatus
                FROM sharedwaterparticipants p
                INNER JOIN sharedwatersessions s
                    ON s.sessionid = p.sessionid
                WHERE p.participantid = :participant_id
                FOR UPDATE OF p, s
            """),
            {"participant_id": participant_id}
        ).mappings().first()

        if not participant:
            raise HTTPException(
                status_code=404,
                detail="Participant not found"
            )

        if participant["farmerid"] != current_user["user_id"]:
            raise HTTPException(
                status_code=403,
                detail="You can only report usage for your own turn"
            )

        if participant["sessionstatus"] not in ("Allocated", "InProgress"):
            raise HTTPException(
                status_code=409,
                detail="Usage can only be reported for an active allocated session"
            )

        if participant["participantstatus"] != "Allocated":
            raise HTTPException(
                status_code=409,
                detail="This turn is not available for a new usage report"
            )

        allocated_minutes = participant["allocatedminutes"]
        if allocated_minutes is None or Decimal(str(allocated_minutes)) <= 0:
            raise HTTPException(
                status_code=400,
                detail="Participant has no allocated minutes"
            )

        existing_report = connection.execute(
            text("""
                SELECT usageid
                FROM waterusagerecords
                WHERE participantid = :participant_id
                ORDER BY usageid
                LIMIT 1
                FOR UPDATE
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
                INSERT INTO waterusagerecords
                (
                    participantid,
                    actualminutes,
                    actualwaterm3,
                    usagedate,
                    notes
                )
                VALUES
                (
                    :participant_id,
                    :actual_minutes,
                    :actual_water,
                    :usage_date,
                    :notes
                )
                RETURNING usageid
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

    if session["sessionstatus"] not in ("Allocated", "InProgress"):
        raise HTTPException(
            status_code=409,
            detail="Only an active allocated session can be completed"
        )

    participants = connection.execute(
        text("""
            SELECT
                p.participantid,
                p.sessionid,
                p.farmerid,
                p.requestedminutes,
                p.allocatedminutes,
                p.priorityscore,
                p.priorityweight,
                p.turnorder,
                p.fixedcostshare,
                p.variablecostshare,
                p.participantstatus,
                p.joinedat,
                u.fullname AS farmername
            FROM sharedwaterparticipants p
            INNER JOIN appusers u
                ON u.userid = p.farmerid
            WHERE p.sessionid = :session_id
              AND p.participantstatus IN ('Joined', 'Allocated', 'Completed')
            ORDER BY p.turnorder, p.joinedat, p.participantid
        """),
        {"session_id": session_id}
    ).mappings().all()

    participants = [dict(row) for row in participants]
    if not participants:
        raise HTTPException(
            status_code=400,
            detail="No allocated participants found"
        )

    if any(p["participantstatus"] != "Completed" for p in participants):
        return None

    actual_water = _get_actual_water_totals(connection, session_id)
    actual_minutes = _get_actual_minute_totals(connection, session_id)
    cost_results, variable_basis = calculate_cost_shares(
        participants,
        session["fixedcosttotal"],
        session["variablecosttotal"],
        actual_water,
        actual_minutes,
        session["hourlyrate"],
    )

    for participant in participants:
        participant_id = participant["participantid"]
        cost = cost_results[participant_id]
        connection.execute(
            text("""
                UPDATE sharedwaterparticipants
                SET
                    fixedcostshare = :fixed_cost,
                    variablecostshare = :variable_cost
                WHERE participantid = :participant_id
                  AND sessionid = :session_id
                  AND participantstatus = 'Completed'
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
            UPDATE sharedwatersessions
            SET
                sessionstatus = 'Completed',
                completedat = NOW(),
                updatedat = NOW()
            WHERE sessionid = :session_id
              AND ownerid = :owner_id
              AND sessionstatus IN ('Allocated', 'InProgress')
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
                "participant_id": participant["participantid"],
                "fixed_cost_share": float(
                    cost_results[participant["participantid"]]["fixed_cost_share"]
                ),
                "variable_cost_share": float(
                    cost_results[participant["participantid"]]["variable_cost_share"]
                ),
                "total_cost_share": float(
                    cost_results[participant["participantid"]]["total_cost_share"]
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
                    p.participantid,
                    p.sessionid,
                    p.participantstatus,
                    s.ownerid,
                    s.sessionstatus
                FROM sharedwaterparticipants p
                INNER JOIN sharedwatersessions s
                    ON s.sessionid = p.sessionid
                WHERE p.participantid = :participant_id
                FOR UPDATE OF p, s
            """),
            {"participant_id": participant_id}
        ).mappings().first()

        if not participant:
            raise HTTPException(
                status_code=404,
                detail="Participant not found"
            )

        if participant["ownerid"] != current_user["user_id"]:
            raise HTTPException(
                status_code=403,
                detail="You do not own this shared session"
            )

        if participant["sessionstatus"] not in ("Allocated", "InProgress"):
            raise HTTPException(
                status_code=409,
                detail="Usage can only be confirmed for an active allocated session"
            )

        if participant["participantstatus"] != "Allocated":
            raise HTTPException(
                status_code=409,
                detail="This turn is already confirmed or is not allocated"
            )

        report = connection.execute(
            text("""
                SELECT
                    COUNT(*) AS reportcount,
                    SUM(actualminutes) AS actualminutes,
                    SUM(actualwaterm3) AS actualwaterm3,
                    MAX(usagedate) AS usagedate
                FROM waterusagerecords
                WHERE participantid = :participant_id
            """),
            {"participant_id": participant_id}
        ).mappings().one()

        if report["reportcount"] == 0:
            raise HTTPException(
                status_code=409,
                detail="The farmer has not submitted a usage report for this turn"
            )

        connection.execute(
            text("""
                UPDATE sharedwaterparticipants
                SET participantstatus = 'Completed'
                WHERE participantid = :participant_id
                  AND sessionid = :session_id
                  AND participantstatus = 'Allocated'
            """),
            {
                "participant_id": participant_id,
                "session_id": participant["sessionid"],
            }
        )

        finalization = _finalize_shared_session_if_confirmed(
            connection,
            participant["sessionid"],
            current_user["user_id"]
        )

    return {
        "message": "Usage report confirmed successfully",
        "participant_id": participant_id,
        "participant_status": "Completed",
        "actual_minutes": report["actualminutes"],
        "actual_water_m3": report["actualwaterm3"],
        "usage_date": report["usagedate"],
        "session_status": (
            finalization["session_status"]
            if finalization
            else participant["sessionstatus"]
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
        "s.ownerid = :user_id"
        if role == "Owner"
        else "p.farmerid = :user_id"
    )
    report_access_filter = (
        "participant.ownerid = :user_id"
        if role == "Owner"
        else "participant.farmerid = :user_id"
    )

    with engine.begin() as connection:
        completed_sessions = connection.execute(
            text(f"""
                SELECT DISTINCT s.sessionid
                FROM sharedwatersessions s
                INNER JOIN sharedwaterparticipants p
                    ON p.sessionid = s.sessionid
                WHERE LOWER(TRIM(s.sessionstatus)) = 'completed'
                  AND {access_filter}
            """),
            {"user_id": user_id}
        ).scalars().all()

        for session_id in completed_sessions:
            _persist_completed_session_costs(connection, session_id)

        rows = connection.execute(
            text(f"""
                WITH usagetotals AS (
                    SELECT
                        participantid,
                        SUM(actualminutes) AS actualminutes,
                        SUM(actualwaterm3) AS actualwaterm3
                    FROM waterusagerecords
                    GROUP BY participantid
                ),
                completedparticipants AS (
                    SELECT
                        s.sessionid,
                        s.ownerid,
                        s.sessiontitle,
                        s.fixedcosttotal,
                        s.variablecosttotal,
                        s.completedat,
                        t.title AS tubewelltitle,
                        t.hourlyrate,
                        p.participantid,
                        p.farmerid,
                        farmer.fullname AS farmername,
                        p.allocatedminutes,
                        p.fixedcostshare,
                        p.variablecostshare,
                        p.participantstatus,
                        usage.actualminutes,
                        usage.actualwaterm3
                    FROM sharedwatersessions s
                    INNER JOIN availabilityslots a
                        ON a.slotid = s.slotid
                    INNER JOIN tubewells t
                        ON t.tubewellid = a.tubewellid
                    INNER JOIN sharedwaterparticipants p
                        ON p.sessionid = s.sessionid
                    INNER JOIN appusers farmer
                        ON farmer.userid = p.farmerid
                    LEFT JOIN usagetotals usage
                        ON usage.participantid = p.participantid
                    WHERE LOWER(TRIM(s.sessionstatus)) = 'completed'
                      AND LOWER(TRIM(p.participantstatus)) = 'completed'
                )
                SELECT
                    participant.*,
                    (
                        SELECT COUNT(*)
                        FROM completedparticipants member
                        WHERE member.sessionid = participant.sessionid
                    ) AS sessionparticipantcount,
                    (
                        SELECT COUNT(*)
                        FROM completedparticipants member
                        WHERE member.sessionid = participant.sessionid
                          AND member.actualwaterm3 IS NOT NULL
                    ) AS participantswithwater
                FROM completedparticipants participant
                WHERE {report_access_filter}
                ORDER BY participant.completedat DESC,
                         participant.sessionid DESC,
                         participant.participantid
            """),
            {"user_id": user_id}
        ).mappings().all()

    reports_by_session = {}
    for row in rows:
        session_id = int(row["sessionid"])
        report = reports_by_session.get(session_id)
        if report is None:
            fixed_total = Decimal(str(row["fixedcosttotal"]))
            variable_total = Decimal(str(row["variablecosttotal"]))
            if fixed_total > 0 and variable_total > 0:
                pricing_type = "Fixed + Variable"
            elif fixed_total > 0:
                pricing_type = "Fixed"
            elif variable_total > 0:
                pricing_type = "Variable"
            else:
                pricing_type = "No charge"

            use_water = (
                row["sessionparticipantcount"] > 0
                and row["participantswithwater"] == row["sessionparticipantcount"]
            )
            report = {
                "id": f"FC-{session_id}",
                "session_id": session_id,
                "session_title": row["sessiontitle"],
                "tubewell_name": row["tubewelltitle"],
                "date": row["completedat"],
                "is_individual": role == "Farmer",
                "pricing_type": pricing_type,
                "status": "Completed",
                "payment_status": None,
                "hourly_rate": float(row["hourlyrate"]),
                "fixed_cost_total": float(fixed_total),
                "variable_cost_total": float(variable_total),
                "session_base_cost": float(fixed_total + variable_total),
                "participant_count": int(row["sessionparticipantcount"]),
                "variable_cost_basis": (
                    "actual_water_m3"
                    if use_water
                    else "allocated_minutes_fallback"
                ),
                "generated_at": row["completedat"],
                "lines": [],
            }
            reports_by_session[session_id] = report

        allocated_minutes = Decimal(str(row["allocatedminutes"] or 0))
        actual_minutes = (
            Decimal(str(row["actualminutes"]))
            if row["actualminutes"] is not None
            else None
        )
        fixed_share = Decimal(str(row["fixedcostshare"] or 0))
        variable_share = Decimal(str(row["variablecostshare"] or 0))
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
                row["hourlyrate"],
            )
            base_fixed_share = fixed_share - overtime_cost
            base_cost = base_fixed_share + variable_share

        report["lines"].append({
            "participant_id": int(row["participantid"]),
            "farmer_id": int(row["farmerid"]),
            "name": row["farmername"],
            "allocated_minutes": float(allocated_minutes),
            "actual_minutes": (
                float(actual_minutes) if actual_minutes is not None else None
            ),
            "overtime_minutes": (
                float(overtime_minutes) if overtime_minutes is not None else None
            ),
            "actual_water_m3": (
                float(row["actualwaterm3"])
                if row["actualwaterm3"] is not None
                else None
            ),
            "hourly_rate": float(row["hourlyrate"]),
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