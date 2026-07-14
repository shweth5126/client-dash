"""
Backend API smoke + RBAC + seed-data integration tests for Edibee Dashboard.
Covers: auth, role-based filtering, seeded clients/packages/deliverables/invoices/
analytics/reports/meta-ads/brand-assets, stats endpoints.
"""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/") or \
           "https://growth-portal-30.preview.emergentagent.com"
API = f"{BASE_URL}/api"

ADMIN = ("admin@edibee.in", "admin123")
BIZ = ("client@aurora.in", "client123")
CREATOR = ("creator@arjun.in", "creator123")
TEAM = ("editor@edibee.in", "team123")


def _login(email, password):
    r = requests.post(f"{API}/auth/login",
                      json={"email": email, "password": password}, timeout=15)
    assert r.status_code == 200, f"login failed for {email}: {r.status_code} {r.text}"
    data = r.json()
    assert "access_token" in data, "access_token missing"
    return data["access_token"], data


def _hdr(tok):
    return {"Authorization": f"Bearer {tok}"}


# ---------- AUTH ----------

class TestAuth:
    def test_me_without_token_returns_401(self):
        r = requests.get(f"{API}/auth/me", timeout=15)
        assert r.status_code == 401

    def test_login_admin_returns_token_and_user(self):
        tok, data = _login(*ADMIN)
        assert data["role"] == "admin"
        assert data["email"] == ADMIN[0]

    def test_login_invalid_password(self):
        r = requests.post(f"{API}/auth/login",
                          json={"email": ADMIN[0], "password": "wrong"}, timeout=15)
        assert r.status_code in (400, 401, 403)

    def test_me_with_token_returns_user(self):
        tok, _ = _login(*ADMIN)
        r = requests.get(f"{API}/auth/me", headers=_hdr(tok), timeout=15)
        assert r.status_code == 200
        assert r.json()["email"] == ADMIN[0]

    def test_login_business_client(self):
        _, data = _login(*BIZ)
        assert data["role"] == "client"
        assert data["client_id"]

    def test_login_creator_client(self):
        _, data = _login(*CREATOR)
        assert data["role"] == "client"
        assert data["client_id"]

    def test_login_team(self):
        _, data = _login(*TEAM)
        assert data["role"] == "team"


# ---------- ADMIN SEED DATA ----------

@pytest.fixture(scope="module")
def admin_token():
    tok, _ = _login(*ADMIN)
    return tok


@pytest.fixture(scope="module")
def biz_data():
    tok, me = _login(*BIZ)
    return tok, me


@pytest.fixture(scope="module")
def creator_data():
    tok, me = _login(*CREATOR)
    return tok, me


class TestAdminSeed:
    def test_clients_admin_sees_all(self, admin_token):
        r = requests.get(f"{API}/clients", headers=_hdr(admin_token), timeout=15)
        assert r.status_code == 200
        clients = r.json()
        names = [c.get("business_name") or c.get("name") for c in clients]
        assert any("Aurora" in (n or "") for n in names), names
        assert any("Arjun" in (n or "") for n in names), names

    def test_packages_returns_four(self, admin_token):
        r = requests.get(f"{API}/packages", headers=_hdr(admin_token), timeout=15)
        assert r.status_code == 200
        pkgs = r.json()
        names = [p.get("name") for p in pkgs]
        for expected in ("Starter", "Growth", "Scale", "Creator Pro"):
            assert expected in names, f"{expected} missing in {names}"

    def test_users_list(self, admin_token):
        r = requests.get(f"{API}/users", headers=_hdr(admin_token), timeout=15)
        assert r.status_code == 200
        users = r.json()
        roles = {u.get("role") for u in users}
        assert "admin" in roles and "team" in roles and "client" in roles

    def test_deliverables_admin(self, admin_token):
        r = requests.get(f"{API}/deliverables", headers=_hdr(admin_token), timeout=15)
        assert r.status_code == 200
        assert len(r.json()) > 0

    def test_invoices_admin(self, admin_token):
        r = requests.get(f"{API}/invoices", headers=_hdr(admin_token), timeout=15)
        assert r.status_code == 200
        invs = r.json()
        assert len(invs) > 0
        for k in ("amount", "status"):
            assert k in invs[0]

    def test_admin_stats(self, admin_token):
        r = requests.get(f"{API}/stats/admin", headers=_hdr(admin_token), timeout=15)
        assert r.status_code == 200
        stats = r.json()
        for k in ("total_clients", "monthly_revenue", "pending_amount"):
            assert k in stats, f"missing {k} in {stats}"

    def test_activities(self, admin_token):
        r = requests.get(f"{API}/activities", headers=_hdr(admin_token), timeout=15)
        assert r.status_code == 200
        assert isinstance(r.json(), list)


# ---------- CLIENT RBAC ----------

class TestClientRBAC:
    def test_business_sees_only_own_client(self, biz_data):
        tok, me = biz_data
        r = requests.get(f"{API}/clients", headers=_hdr(tok), timeout=15)
        assert r.status_code == 200
        clients = r.json()
        assert len(clients) == 1
        assert clients[0]["id"] == me["client_id"]

    def test_creator_sees_only_own(self, creator_data):
        tok, me = creator_data
        r = requests.get(f"{API}/clients", headers=_hdr(tok), timeout=15)
        assert r.status_code == 200
        clients = r.json()
        assert len(clients) == 1
        assert clients[0]["id"] == me["client_id"]

    def test_business_deliverables_only_own(self, biz_data):
        tok, me = biz_data
        r = requests.get(f"{API}/deliverables", headers=_hdr(tok), timeout=15)
        assert r.status_code == 200
        dels = r.json()
        assert len(dels) >= 1
        for d in dels:
            assert d.get("client_id") == me["client_id"]

    def test_business_invoices_only_own(self, biz_data):
        tok, me = biz_data
        r = requests.get(f"{API}/invoices", headers=_hdr(tok), timeout=15)
        assert r.status_code == 200
        for inv in r.json():
            assert inv["client_id"] == me["client_id"]

    def test_business_analytics(self, biz_data):
        tok, _ = biz_data
        r = requests.get(f"{API}/analytics", headers=_hdr(tok), timeout=15)
        assert r.status_code == 200

    def test_business_reports(self, biz_data):
        tok, _ = biz_data
        r = requests.get(f"{API}/reports", headers=_hdr(tok), timeout=15)
        assert r.status_code == 200

    def test_business_meta_ads(self, biz_data):
        tok, _ = biz_data
        r = requests.get(f"{API}/meta-ads", headers=_hdr(tok), timeout=15)
        assert r.status_code == 200

    def test_business_brand_assets(self, biz_data):
        tok, me = biz_data
        r = requests.get(f"{API}/brand-assets/{me['client_id']}",
                        headers=_hdr(tok), timeout=15)
        assert r.status_code == 200

    def test_creator_brand_assets(self, creator_data):
        tok, me = creator_data
        r = requests.get(f"{API}/brand-assets/{me['client_id']}",
                        headers=_hdr(tok), timeout=15)
        # creator may have empty/no brand assets - any 200/404 is fine here
        assert r.status_code in (200, 404)


# ---------- TEAM ----------

class TestTeam:
    def test_team_clients_only_assigned(self):
        tok, me = _login(*TEAM)
        r = requests.get(f"{API}/clients", headers=_hdr(tok), timeout=15)
        assert r.status_code == 200
        clients = r.json()
        assigned = set(me.get("assigned_client_ids") or [])
        if assigned:
            for c in clients:
                assert c["id"] in assigned
        # team should at most see assigned clients (could be empty)
        assert isinstance(clients, list)


# ---------- LOGOUT ----------

class TestLogout:
    def test_logout(self):
        tok, _ = _login(*BIZ)
        r = requests.post(f"{API}/auth/logout",
                         headers=_hdr(tok), timeout=15)
        assert r.status_code in (200, 204)
