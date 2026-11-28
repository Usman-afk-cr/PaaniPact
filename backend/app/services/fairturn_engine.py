from decimal import Decimal, ROUND_DOWN


CENT = Decimal("0.01")


def D(value):
    return Decimal(str(value))


def allocate_fair_turn(participants, available_minutes):
    """
    Weighted progressive-filling allocation.

    - Never exceeds slot capacity.
    - Never exceeds an individual request.
    - Higher urgency gets a higher allocation weight.
    - Unused capacity is redistributed when a participant reaches
      their requested-minutes cap.
    """

    capacity = max(Decimal("0"), D(available_minutes))
    result = {}

    items = []

    for participant in participants:
        participant_id = int(participant["ParticipantID"])
        requested = max(
            Decimal("0"),
            D(participant["RequestedMinutes"])
        )
        weight = max(
            Decimal("0.01"),
            D(participant["PriorityWeight"])
        )

        result[participant_id] = Decimal("0.00")

        if requested > 0:
            items.append({
                "id": participant_id,
                "remaining": requested,
                "weight": weight,
                "urgency": D(participant["PriorityScore"]),
                "joined": participant["JoinedAt"],
            })

    total_demand = sum(
        (item["remaining"] for item in items),
        Decimal("0")
    )

    if not items or capacity <= 0:
        return result

    if total_demand <= capacity:
        for item in items:
            result[item["id"]] = item["remaining"].quantize(
                CENT, rounding=ROUND_DOWN
            )
        return result

    remaining_capacity = capacity

    # Weighted progressive filling: cap satisfied participants and
    # redistribute their unused share among the remaining participants.
    active = list(items)

    while active and remaining_capacity >= CENT:
        total_weight = sum(
            (item["weight"] for item in active),
            Decimal("0")
        )

        if total_weight <= 0:
            break

        capped = []

        for item in active:
            ideal_share = (
                remaining_capacity * item["weight"] / total_weight
            )

            if ideal_share >= item["remaining"]:
                capped.append(item)

        if capped:
            for item in capped:
                amount = item["remaining"].quantize(
                    CENT, rounding=ROUND_DOWN
                )
                result[item["id"]] += amount
                remaining_capacity -= amount
                active.remove(item)
            continue

        allocations = []

        for item in active:
            amount = (
                remaining_capacity * item["weight"] / total_weight
            ).quantize(CENT, rounding=ROUND_DOWN)

            amount = min(amount, item["remaining"])
            allocations.append((item, amount))

        used = sum(
            (amount for _, amount in allocations),
            Decimal("0")
        )

        for item, amount in allocations:
            result[item["id"]] += amount

        remaining_capacity -= used

        # Distribute remaining cents deterministically by urgency.
        ordered = sorted(
            active,
            key=lambda item: (
                -item["urgency"],
                item["joined"],
                item["id"],
            )
        )

        while remaining_capacity >= CENT:
            progressed = False

            for item in ordered:
                room = item["remaining"] - result[item["id"]]

                if room >= CENT and remaining_capacity >= CENT:
                    result[item["id"]] += CENT
                    remaining_capacity -= CENT
                    progressed = True

            if not progressed:
                break

        break

    return {
        participant_id: amount.quantize(CENT)
        for participant_id, amount in result.items()
    }


def build_turn_order(participants):
    return sorted(
        participants,
        key=lambda item: (
            -float(item["PriorityScore"]),
            item["JoinedAt"],
            int(item["ParticipantID"]),
        )
    )
