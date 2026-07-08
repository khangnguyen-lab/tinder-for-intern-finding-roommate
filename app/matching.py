"""Compatibility scoring between two intern profiles.

Returns a 0-100 score plus human-readable reasons explaining the score,
which the frontend renders as "why you match" chips on each swipe card.

Weights:
    Budget overlap        30
    Cleanliness           20
    Sleep schedule        15
    Guests preference     15
    Smoking               10
    Drinking              10
"""

from app.models import DrinkingPreference, GuestsPreference, Profile, SleepSchedule

SLEEP_LABELS = {
    SleepSchedule.EARLY_BIRD: "early birds",
    SleepSchedule.FLEXIBLE: "flexible sleepers",
    SleepSchedule.NIGHT_OWL: "night owls",
}


def compatibility(a: Profile, b: Profile) -> tuple[int, list[str]]:
    """Score profile `b` against profile `a`. Returns (score, reasons)."""
    score = 0
    reasons: list[str] = []

    # Budget overlap — 30 pts, scaled by how much of each range is shared
    overlap_min = max(a.budget_min, b.budget_min)
    overlap_max = min(a.budget_max, b.budget_max)
    if overlap_min <= overlap_max:
        overlap_span = overlap_max - overlap_min
        a_span = (a.budget_max - a.budget_min) or 1
        b_span = (b.budget_max - b.budget_min) or 1
        coverage = min(overlap_span / a_span, overlap_span / b_span, 1.0)
        score += round(30 * (0.5 + 0.5 * coverage))  # any overlap earns at least 15
        reasons.append(f"Budgets align (${overlap_min}–${overlap_max}/mo)")

    # Cleanliness — 20 pts, minus 5 per point of difference
    clean_diff = abs(a.cleanliness - b.cleanliness)
    score += max(0, 20 - clean_diff * 5)
    if clean_diff == 0:
        reasons.append("Same cleanliness standards")
    elif clean_diff == 1:
        reasons.append("Similar cleanliness standards")

    # Sleep schedule — 15 pts exact, 8 if either side is flexible
    if a.sleep_schedule == b.sleep_schedule:
        score += 15
        reasons.append(f"Both {SLEEP_LABELS[a.sleep_schedule]}")
    elif SleepSchedule.FLEXIBLE in (a.sleep_schedule, b.sleep_schedule):
        score += 8
        reasons.append("Compatible sleep schedules")

    # Guests preference — 15 pts exact; NEVER vs OFTEN is a conflict (0 pts)
    if a.guests_preference == b.guests_preference:
        score += 15
        reasons.append("Agree on having guests over")
    else:
        conflict = {a.guests_preference, b.guests_preference} == {
            GuestsPreference.NEVER,
            GuestsPreference.OFTEN,
        }
        if not conflict:
            score += 7

    # Smoking — 10 pts if matched; non-smoker paired with smoker earns nothing
    if a.smoking == b.smoking:
        score += 10
        if not a.smoking:
            reasons.append("Both non-smokers")
    elif a.smoking and not b.smoking:
        score += 5

    # Drinking — 10 pts exact, 5 if either is occasional
    if a.drinking == b.drinking:
        score += 10
        reasons.append("Matching drinking habits")
    elif DrinkingPreference.OCCASIONALLY in (a.drinking, b.drinking):
        score += 5

    return min(score, 100), reasons[:4]


def dates_overlap(a: Profile, b: Profile) -> bool:
    return a.start_date <= b.end_date and a.end_date >= b.start_date


def budgets_overlap(a: Profile, b: Profile) -> bool:
    return a.budget_min <= b.budget_max and a.budget_max >= b.budget_min
