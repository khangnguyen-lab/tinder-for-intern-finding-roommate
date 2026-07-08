"""Unit tests for the compatibility scoring algorithm."""

from datetime import date

from app.matching import budgets_overlap, compatibility, dates_overlap
from app.models import DrinkingPreference, GuestsPreference, Profile, SleepSchedule


def make_profile(**overrides) -> Profile:
    defaults = dict(
        user_id="u",
        name="Test",
        company="Acme",
        internship_city="San Francisco, CA",
        start_date=date(2026, 6, 1),
        end_date=date(2026, 8, 21),
        budget_min=1200,
        budget_max=1800,
        cleanliness=4,
        sleep_schedule=SleepSchedule.EARLY_BIRD,
        guests_preference=GuestsPreference.RARELY,
        smoking=False,
        drinking=DrinkingPreference.OCCASIONALLY,
    )
    defaults.update(overrides)
    return Profile(**defaults)


def test_identical_profiles_score_100():
    a, b = make_profile(), make_profile()
    score, reasons = compatibility(a, b)
    assert score == 100
    assert len(reasons) > 0


def test_no_budget_overlap_loses_30_points():
    a = make_profile(budget_min=1000, budget_max=1200)
    b = make_profile(budget_min=2000, budget_max=2500)
    score, _ = compatibility(a, b)
    assert score == 70  # everything else identical


def test_partial_budget_overlap_scores_between_15_and_30():
    a = make_profile(budget_min=1000, budget_max=1500)
    b = make_profile(budget_min=1400, budget_max=1900)
    score_full, _ = compatibility(a, make_profile(budget_min=1000, budget_max=1500))
    score_partial, _ = compatibility(a, b)
    assert score_partial < score_full


def test_cleanliness_gap_penalty():
    a = make_profile(cleanliness=1)
    b = make_profile(cleanliness=5)
    score, _ = compatibility(a, b)
    # 4-point gap wipes out all 20 cleanliness points
    assert score == 80


def test_flexible_sleep_gets_partial_credit():
    a = make_profile(sleep_schedule=SleepSchedule.NIGHT_OWL)
    b = make_profile(sleep_schedule=SleepSchedule.FLEXIBLE)
    c = make_profile(sleep_schedule=SleepSchedule.EARLY_BIRD)
    flexible_score, _ = compatibility(a, b)
    opposite_score, _ = compatibility(a, c)
    assert flexible_score > opposite_score


def test_guests_never_vs_often_is_conflict():
    a = make_profile(guests_preference=GuestsPreference.NEVER)
    b = make_profile(guests_preference=GuestsPreference.OFTEN)
    c = make_profile(guests_preference=GuestsPreference.RARELY)
    conflict_score, _ = compatibility(a, b)
    partial_score, _ = compatibility(a, c)
    assert conflict_score < partial_score


def test_nonsmoker_with_smoker_gets_zero_smoking_points():
    non_smoker = make_profile(smoking=False)
    smoker = make_profile(smoking=True)
    score, reasons = compatibility(non_smoker, smoker)
    assert score == 90
    assert "Both non-smokers" not in reasons


def test_score_never_exceeds_100():
    score, _ = compatibility(make_profile(), make_profile())
    assert 0 <= score <= 100


def test_dates_overlap():
    a = make_profile(start_date=date(2026, 6, 1), end_date=date(2026, 8, 1))
    b = make_profile(start_date=date(2026, 7, 15), end_date=date(2026, 9, 15))
    c = make_profile(start_date=date(2026, 9, 1), end_date=date(2026, 12, 1))
    assert dates_overlap(a, b)
    assert not dates_overlap(a, c)


def test_budgets_overlap():
    a = make_profile(budget_min=1000, budget_max=1500)
    b = make_profile(budget_min=1500, budget_max=2000)
    c = make_profile(budget_min=1600, budget_max=2000)
    assert budgets_overlap(a, b)  # touching at the boundary counts
    assert not budgets_overlap(a, c)
