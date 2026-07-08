"""End-to-end API tests: auth, profiles, swiping, matching, messaging, admin."""

from tests.conftest import make_verified_user, signup


class TestAuth:
    def test_register_login_me(self, client):
        signup(client, "new@example.com")
        me = client.get("/api/auth/me")
        assert me.status_code == 200
        assert me.json()["email"] == "new@example.com"
        assert me.json()["is_verified"] is False

    def test_duplicate_email_rejected(self, client):
        signup(client, "dupe@example.com")
        res = client.post(
            "/api/auth/register",
            json={"email": "dupe@example.com", "password": "Password123!"},
        )
        assert res.status_code == 409

    def test_wrong_password_rejected(self, client):
        signup(client, "a@example.com")
        res = client.post(
            "/api/auth/login", json={"email": "a@example.com", "password": "wrong-password"}
        )
        assert res.status_code == 401

    def test_short_password_rejected(self, client):
        res = client.post(
            "/api/auth/register", json={"email": "b@example.com", "password": "short"}
        )
        assert res.status_code == 422

    def test_me_requires_auth(self, client):
        client.cookies.clear()
        assert client.get("/api/auth/me").status_code == 401


class TestProfile:
    def test_create_and_get_profile(self, client, profile_payload):
        signup(client, "p@example.com")
        res = client.post("/api/profile", json=profile_payload)
        assert res.status_code == 201
        got = client.get("/api/profile").json()
        assert got["name"] == "Test Intern"
        assert got["budget_min"] == 1200

    def test_invalid_budget_range_rejected(self, client, profile_payload):
        signup(client, "p2@example.com")
        profile_payload["budget_min"] = 2000
        profile_payload["budget_max"] = 1000
        assert client.post("/api/profile", json=profile_payload).status_code == 422

    def test_end_before_start_rejected(self, client, profile_payload):
        signup(client, "p3@example.com")
        profile_payload["start_date"] = "2026-08-01"
        profile_payload["end_date"] = "2026-06-01"
        assert client.post("/api/profile", json=profile_payload).status_code == 422


class TestSwipeAndMatch:
    def test_unverified_user_cannot_swipe(self, client, profile_payload):
        signup(client, "unverified@example.com")
        client.post("/api/profile", json=profile_payload)
        assert client.get("/api/swipe/candidates").status_code == 403

    def test_candidates_filtered_by_city(self, client):
        make_verified_user(client, "sf@example.com")
        make_verified_user(
            client, "seattle@example.com", {"internship_city": "Seattle, WA"}
        )
        me = make_verified_user(client, "me@example.com")
        client.post(
            "/api/auth/login", json={"email": "me@example.com", "password": "Password123!"}
        )
        cands = client.get("/api/swipe/candidates").json()
        emails_seen = {c["profile"]["user_id"] for c in cands}
        assert me["id"] not in emails_seen
        assert len(cands) == 1  # only the SF user; Seattle filtered out

    def test_mutual_like_creates_match(self, client):
        a = make_verified_user(client, "alice2@example.com")
        b = make_verified_user(client, "bob2@example.com")

        client.post("/api/auth/login", json={"email": "alice2@example.com", "password": "Password123!"})
        res = client.post("/api/swipe", json={"to_user_id": b["id"], "liked": True})
        assert res.json()["matched"] is False

        client.post("/api/auth/login", json={"email": "bob2@example.com", "password": "Password123!"})
        res = client.post("/api/swipe", json={"to_user_id": a["id"], "liked": True})
        body = res.json()
        assert body["matched"] is True
        assert body["matched_profile"]["name"] == "Test Intern"

        matches = client.get("/api/matches").json()
        assert len(matches) == 1

    def test_pass_does_not_match(self, client):
        a = make_verified_user(client, "x@example.com")
        b = make_verified_user(client, "y@example.com")
        client.post("/api/auth/login", json={"email": "x@example.com", "password": "Password123!"})
        client.post("/api/swipe", json={"to_user_id": b["id"], "liked": True})
        client.post("/api/auth/login", json={"email": "y@example.com", "password": "Password123!"})
        res = client.post("/api/swipe", json={"to_user_id": a["id"], "liked": False})
        assert res.json()["matched"] is False

    def test_double_swipe_rejected(self, client):
        b = make_verified_user(client, "target@example.com")
        make_verified_user(client, "swiper@example.com")
        client.post("/api/auth/login", json={"email": "swiper@example.com", "password": "Password123!"})
        client.post("/api/swipe", json={"to_user_id": b["id"], "liked": True})
        res = client.post("/api/swipe", json={"to_user_id": b["id"], "liked": True})
        assert res.status_code == 409

    def test_blocked_user_not_in_candidates(self, client):
        blocked = make_verified_user(client, "blocked@example.com")
        make_verified_user(client, "blocker@example.com")
        client.post("/api/auth/login", json={"email": "blocker@example.com", "password": "Password123!"})
        client.post(f"/api/users/{blocked['id']}/block")
        cands = client.get("/api/swipe/candidates").json()
        assert all(c["profile"]["user_id"] != blocked["id"] for c in cands)


class TestMessages:
    def _make_match(self, client):
        a = make_verified_user(client, "m1@example.com")
        b = make_verified_user(client, "m2@example.com")
        client.post("/api/auth/login", json={"email": "m1@example.com", "password": "Password123!"})
        client.post("/api/swipe", json={"to_user_id": b["id"], "liked": True})
        client.post("/api/auth/login", json={"email": "m2@example.com", "password": "Password123!"})
        res = client.post("/api/swipe", json={"to_user_id": a["id"], "liked": True})
        return res.json()["match_id"], a, b

    def test_send_and_read_messages(self, client):
        match_id, a, b = self._make_match(client)  # logged in as m2
        res = client.post(f"/api/messages/{match_id}", json={"content": "Hey!"})
        assert res.status_code == 201

        client.post("/api/auth/login", json={"email": "m1@example.com", "password": "Password123!"})
        msgs = client.get(f"/api/messages/{match_id}").json()
        assert len(msgs) == 1
        assert msgs[0]["content"] == "Hey!"

        # Reading marked it read — sender should now see read_at set
        client.post("/api/auth/login", json={"email": "m2@example.com", "password": "Password123!"})
        msgs = client.get(f"/api/messages/{match_id}").json()
        assert msgs[0]["read_at"] is not None

    def test_outsider_cannot_read_messages(self, client):
        match_id, _, _ = self._make_match(client)
        make_verified_user(client, "outsider@example.com")
        client.post("/api/auth/login", json={"email": "outsider@example.com", "password": "Password123!"})
        assert client.get(f"/api/messages/{match_id}").status_code == 404


class TestAdmin:
    def test_non_admin_blocked(self, client):
        signup(client, "pleb@example.com")
        assert client.get("/api/admin/stats").status_code == 403

    def test_admin_stats_and_verification(self, client):
        signup(client, "admin@example.com")
        from app.models import User
        from tests.conftest import TestSession

        db = TestSession()
        admin = db.query(User).filter(User.email == "admin@example.com").one()
        admin.is_admin = True
        db.commit()
        db.close()

        stats = client.get("/api/admin/stats")
        assert stats.status_code == 200
        assert stats.json()["total_users"] == 1
