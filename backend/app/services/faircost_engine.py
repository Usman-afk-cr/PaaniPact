from decimal import Decimal, ROUND_HALF_UP


CENT = Decimal("0.01")


def D(value):
    return Decimal(str(value or 0))


def distribute_money(total, participants, weights):
    """
    Distributes a monetary amount in cents.
    The final shares always sum exactly to the supplied total.
    """

    total = D(total).quantize(CENT, rounding=ROUND_HALF_UP)

    ids = [int(p["ParticipantID"]) for p in participants]
    result = {participant_id: Decimal("0.00") for participant_id in ids}

    positive_weights = {
        int(p["ParticipantID"]): max(
            Decimal("0"),
            D(weights.get(int(p["ParticipantID"]), 0))
        )
        for p in participants
    }

    weight_sum = sum(positive_weights.values(), Decimal("0"))

    if not ids or total <= 0 or weight_sum <= 0:
        return result

    assigned = Decimal("0.00")

    for participant_id in ids:
        share = (
            total * positive_weights[participant_id] / weight_sum
        ).quantize(CENT, rounding=ROUND_HALF_UP)

        result[participant_id] = share
        assigned += share

    difference = total - assigned

    # Resolve rounding remainder without changing total cost.
    ordered_ids = sorted(
        ids,
        key=lambda participant_id: (
            -positive_weights[participant_id],
            participant_id,
        )
    )

    index = 0
    while difference != 0 and ordered_ids:
        participant_id = ordered_ids[index % len(ordered_ids)]

        adjustment = CENT if difference > 0 else -CENT
        result[participant_id] += adjustment
        difference -= adjustment
        index += 1

    return result


def calculate_overtime_cost(allocated_minutes, actual_minutes, hourly_rate):
    allocated = max(Decimal("0"), D(allocated_minutes))
    actual = max(Decimal("0"), D(actual_minutes))
    rate = max(Decimal("0"), D(hourly_rate))
    overtime_minutes = max(Decimal("0"), actual - allocated)
    overtime_cost = (
        rate * overtime_minutes / Decimal("60")
    ).quantize(CENT, rounding=ROUND_HALF_UP)
    return overtime_minutes, overtime_cost


def calculate_cost_shares(
    participants,
    fixed_cost_total,
    variable_cost_total,
    actual_water_by_participant=None,
    actual_minutes_by_participant=None,
    hourly_rate=0,
):
    """
    Fixed cost: proportional to allocated minutes.
    Variable cost: proportional to actual water where all participants
    have recorded actual water; otherwise allocated minutes. Confirmed
    overtime is added to the persisted fixed share at the tubewell rate.
    """

    actual_water_by_participant = actual_water_by_participant or {}
    actual_minutes_by_participant = actual_minutes_by_participant or {}

    minute_weights = {
        int(p["ParticipantID"]): max(
            Decimal("0"),
            D(p["AllocatedMinutes"])
        )
        for p in participants
    }

    has_complete_water_data = (
        bool(participants)
        and all(
            int(p["ParticipantID"]) in actual_water_by_participant
            and actual_water_by_participant[int(p["ParticipantID"])] is not None
            for p in participants
        )
    )

    if has_complete_water_data:
        variable_weights = {
            int(p["ParticipantID"]): max(
                Decimal("0"),
                D(actual_water_by_participant[int(p["ParticipantID"])])
            )
            for p in participants
        }
        variable_basis = "actual_water_m3"
    else:
        variable_weights = minute_weights
        variable_basis = "allocated_minutes_fallback"

    fixed_shares = distribute_money(
        fixed_cost_total,
        participants,
        minute_weights
    )

    variable_shares = distribute_money(
        variable_cost_total,
        participants,
        variable_weights
    )

    overtime_shares = {}
    for participant in participants:
        participant_id = int(participant["ParticipantID"])
        overtime_minutes, overtime_cost = calculate_overtime_cost(
            participant["AllocatedMinutes"],
            actual_minutes_by_participant.get(participant_id, 0),
            hourly_rate,
        )
        overtime_shares[participant_id] = overtime_cost
        fixed_shares[participant_id] += overtime_cost

    return {
        participant_id: {
            "fixed_cost_share": fixed_shares[participant_id],
            "overtime_cost_share": overtime_shares[participant_id],
            "base_fixed_cost_share": (
                fixed_shares[participant_id] - overtime_shares[participant_id]
            ),
            "variable_cost_share": variable_shares[participant_id],
            "total_cost_share": (
                fixed_shares[participant_id]
                + variable_shares[participant_id]
            ),
        }
        for participant_id in fixed_shares
    }, variable_basis

