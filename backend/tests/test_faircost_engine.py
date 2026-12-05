import unittest
from decimal import Decimal

from app.services.faircost_engine import calculate_cost_shares


class FairCostEngineTests(unittest.TestCase):
    def test_fixed_cost_uses_allocation_and_persists_positive_overtime(self):
        participants = [
            {"ParticipantID": 1, "AllocatedMinutes": Decimal("120")},
            {"ParticipantID": 2, "AllocatedMinutes": Decimal("120")},
        ]

        costs, _ = calculate_cost_shares(
            participants,
            Decimal("2400"),
            Decimal("0"),
            actual_minutes_by_participant={1: 120, 2: 150},
            hourly_rate=Decimal("600"),
        )

        self.assertEqual(costs[1]["base_fixed_cost_share"], Decimal("1200.00"))
        self.assertEqual(costs[1]["overtime_cost_share"], Decimal("0.00"))
        self.assertEqual(costs[1]["total_cost_share"], Decimal("1200.00"))
        self.assertEqual(costs[2]["base_fixed_cost_share"], Decimal("1200.00"))
        self.assertEqual(costs[2]["overtime_cost_share"], Decimal("300.00"))
        self.assertEqual(costs[2]["total_cost_share"], Decimal("1500.00"))

    def test_variable_cost_uses_complete_actual_water_volumes(self):
        participants = [
            {"ParticipantID": 1, "AllocatedMinutes": Decimal("60")},
            {"ParticipantID": 2, "AllocatedMinutes": Decimal("60")},
        ]

        costs, basis = calculate_cost_shares(
            participants,
            Decimal("0"),
            Decimal("1000"),
            {1: Decimal("2"), 2: Decimal("8")},
            {1: 60, 2: 60},
            Decimal("600"),
        )

        self.assertEqual(basis, "actual_water_m3")
        self.assertEqual(costs[1]["variable_cost_share"], Decimal("200.00"))
        self.assertEqual(costs[2]["variable_cost_share"], Decimal("800.00"))

    def test_missing_water_volume_falls_back_to_allocated_minutes(self):
        participants = [
            {"ParticipantID": 1, "AllocatedMinutes": Decimal("60")},
            {"ParticipantID": 2, "AllocatedMinutes": Decimal("180")},
        ]

        costs, basis = calculate_cost_shares(
            participants,
            Decimal("0"),
            Decimal("1000"),
            {1: Decimal("2"), 2: None},
            {1: 60, 2: 180},
            Decimal("600"),
        )

        self.assertEqual(basis, "allocated_minutes_fallback")
        self.assertEqual(costs[1]["variable_cost_share"], Decimal("250.00"))
        self.assertEqual(costs[2]["variable_cost_share"], Decimal("750.00"))
        self.assertEqual(costs[2]["overtime_cost_share"], Decimal("0.00"))

    def test_single_participant_overtime_recalculation_is_idempotent(self):
        participant = [{"ParticipantID": 5, "AllocatedMinutes": Decimal("60")}]

        first, _ = calculate_cost_shares(
            participant,
            Decimal("100"),
            Decimal("200"),
            {5: None},
            {5: 90},
            Decimal("1200"),
        )
        second, _ = calculate_cost_shares(
            participant,
            Decimal("100"),
            Decimal("200"),
            {5: None},
            {5: 90},
            Decimal("1200"),
        )

        self.assertEqual(first, second)
        self.assertEqual(first[5]["overtime_cost_share"], Decimal("600.00"))
        self.assertEqual(first[5]["total_cost_share"], Decimal("900.00"))


if __name__ == "__main__":
    unittest.main()
