"""
Iteration 2 backend tests:
- Invoice PDF upload (admin) + private auth-gated download
- Static /api/files/* mount must NOT exist
- Per-client permission overrides (grant/revoke) reflected in /auth/me
- Admin package edit (price/features)
- Admin add project & calendar event
"""
import io
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/") or \
           "https://growth-portal-30.preview.emergentagent.com"
API = f"{BASE_URL}/api"

ADMIN = ("admin@edibee.in", "admin123")
BIZ = ("client@aurora.in", "client123")
CREATOR = ("creator@arjun.in", "creator123")


def _login(email, password):
    r = requests.post(f"{API}/auth/login",
                      json={"email": email, "password": password}, timeout=15)
    assert r.status_code == 200, f"login failed for {email}: {r.text}"
    d = r.json()
    return d["access_token"], d


def _hdr(tok):
    return {"Authorization": f"Bearer {tok}"}


# Minimal valid PDF bytes
_PDF_BYTES = (
    b"%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n"
    b"2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n"
    b"3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 144]>>endobj\n"
    b"xref\n0 4\n0000000000 65535 f \n0000000010 00000 n \n"
    b"0000000053 00000 n \n0000000098 00000 n \n"
    b"trailer<</Size 4/Root 1 0 R>>\nstartxref\n149\n%%EOF\n"
)


@pytest.fixture(scope="module")
def admin_token():
    tok, _ = _login(*ADMIN)
    return tok


@pytest.fixture(scope="module")
def aurora_client_id(admin_token):
    r = requests.get(f"{API}/clients", headers=_hdr(admin_token), timeout=15)
    for c in r.json():
        if "Aurora" in (c.get("business_name") or ""):
            return c["id"]
    pytest.skip("Aurora client not seeded")


@pytest.fixture(scope="module")
def arjun_client_id(admin_token):
    r = requests.get(f"{API}/clients", headers=_hdr(admin_token), timeout=15)
    for c in r.json():
        if "Arjun" in (c.get("business_name") or ""):
            return c["id"]
    pytest.skip("Arjun client not seeded")


@pytest.fixture(scope="module")
def aurora_invoice_id(admin_token, aurora_client_id):
    """Find or create an invoice for Aurora."""
    r = requests.get(f"{API}/invoices", headers=_hdr(admin_token),
                     params={"client_id": aurora_client_id}, timeout=15)
    if r.status_code == 200 and r.json():
        return r.json()[0]["id"]
    # create one
    r = requests.post(f"{API}/invoices", headers=_hdr(admin_token), json={
        "client_id": aurora_client_id,
        "invoice_number": "TEST-INV-001",
        "amount": 1000,
        "status": "pending",
        "invoice_date": "2026-01-01",
    }, timeout=15)
    assert r.status_code == 200, r.text
    return r.json()["id"]


# ---------- INVOICE PDF UPLOAD + AUTH-GATED DOWNLOAD ----------

class TestInvoicePDF:
    def test_old_static_mount_does_not_exist(self):
        r = requests.get(f"{BASE_URL}/api/files/anything.pdf", timeout=15,
                         allow_redirects=False)
        # Must NOT be 200 (i.e. no public static serving). 401/403/404/405 OK.
        assert r.status_code != 200, f"/api/files/* still served! status={r.status_code}"

    def test_admin_uploads_pdf(self, admin_token, aurora_invoice_id):
        files = {"file": ("aurora_invoice.pdf", io.BytesIO(_PDF_BYTES), "application/pdf")}
        r = requests.post(
            f"{API}/invoices/{aurora_invoice_id}/upload",
            headers=_hdr(admin_token), files=files, timeout=20,
        )
        assert r.status_code == 200, r.text
        j = r.json()
        assert "pdf_key" in j and j["pdf_key"].endswith(".pdf")

    def test_anonymous_download_returns_401(self, aurora_invoice_id):
        r = requests.get(f"{API}/invoices/{aurora_invoice_id}/download", timeout=15)
        assert r.status_code == 401, r.status_code

    def test_owner_client_can_download(self, aurora_invoice_id):
        tok, _ = _login(*BIZ)
        r = requests.get(f"{API}/invoices/{aurora_invoice_id}/download",
                         headers=_hdr(tok), timeout=15)
        assert r.status_code == 200, r.text
        assert r.headers["content-type"].startswith("application/pdf")
        assert r.content.startswith(b"%PDF")

    def test_other_client_forbidden(self, aurora_invoice_id):
        tok, _ = _login(*CREATOR)
        r = requests.get(f"{API}/invoices/{aurora_invoice_id}/download",
                         headers=_hdr(tok), timeout=15)
        assert r.status_code == 403, r.status_code

    def test_admin_can_download(self, admin_token, aurora_invoice_id):
        r = requests.get(f"{API}/invoices/{aurora_invoice_id}/download",
                         headers=_hdr(admin_token), timeout=15)
        assert r.status_code == 200

    def test_only_pdf_allowed(self, admin_token, aurora_invoice_id):
        files = {"file": ("not_pdf.txt", io.BytesIO(b"hello"), "text/plain")}
        r = requests.post(
            f"{API}/invoices/{aurora_invoice_id}/upload",
            headers=_hdr(admin_token), files=files, timeout=15,
        )
        assert r.status_code == 400


# ---------- PER-CLIENT PERMISSION OVERRIDES ----------

class TestPermissionOverrides:
    def _get_me_perms(self, email, password):
        tok, _ = _login(email, password)
        r = requests.get(f"{API}/auth/me", headers=_hdr(tok), timeout=15)
        assert r.status_code == 200
        me = r.json()
        pkg = me.get("package") or {}
        return set(pkg.get("permissions") or [])

    def test_grant_meta_ads_to_creator(self, admin_token, arjun_client_id):
        # Default: creator does NOT have meta_ads
        base = self._get_me_perms(*CREATOR)
        had_initially = "meta_ads" in base

        # Grant
        r = requests.patch(
            f"{API}/clients/{arjun_client_id}",
            headers=_hdr(admin_token),
            json={"permission_overrides": {"meta_ads": "grant"}}, timeout=15)
        assert r.status_code == 200, r.text

        after = self._get_me_perms(*CREATOR)
        assert "meta_ads" in after, f"meta_ads not granted via override: {after}"

        # Revert (clear overrides)
        r = requests.patch(
            f"{API}/clients/{arjun_client_id}",
            headers=_hdr(admin_token),
            json={"permission_overrides": {}}, timeout=15)
        assert r.status_code == 200
        cleared = self._get_me_perms(*CREATOR)
        assert ("meta_ads" in cleared) == had_initially

    def test_revoke_audience_insights_from_aurora(self, admin_token, aurora_client_id):
        base = self._get_me_perms(*BIZ)
        # If Scale doesn't include audience_insights, skip
        if "audience_insights" not in base:
            pytest.skip("Scale package no longer includes audience_insights")

        r = requests.patch(
            f"{API}/clients/{aurora_client_id}",
            headers=_hdr(admin_token),
            json={"permission_overrides": {"audience_insights": "revoke"}}, timeout=15)
        assert r.status_code == 200

        after = self._get_me_perms(*BIZ)
        assert "audience_insights" not in after

        # Revert
        requests.patch(
            f"{API}/clients/{aurora_client_id}",
            headers=_hdr(admin_token),
            json={"permission_overrides": {}}, timeout=15)
        restored = self._get_me_perms(*BIZ)
        assert "audience_insights" in restored


# ---------- ADMIN: PACKAGE EDIT ----------

class TestPackageEdit:
    def test_admin_update_package_price_and_features(self, admin_token):
        r = requests.get(f"{API}/packages", headers=_hdr(admin_token), timeout=15)
        pkgs = r.json()
        target = next((p for p in pkgs if p["name"] == "Starter"), pkgs[0])
        original_price = target.get("price")
        new_price = (original_price or 0) + 111
        new_features = (target.get("features") or []) + [
            {"key": "TEST_extra", "label": "Test Extra", "type": "qty", "value": 5}
        ]
        r = requests.patch(
            f"{API}/packages/{target['id']}",
            headers=_hdr(admin_token),
            json={"price": new_price, "features": new_features}, timeout=15)
        assert r.status_code == 200, r.text
        updated = r.json()
        assert updated["price"] == new_price
        assert any(f.get("key") == "TEST_extra" for f in updated.get("features") or [])

        # Revert
        r = requests.patch(
            f"{API}/packages/{target['id']}",
            headers=_hdr(admin_token),
            json={"price": original_price,
                  "features": target.get("features") or []}, timeout=15)
        assert r.status_code == 200


# ---------- ADMIN: ADD PROJECT ----------

class TestAddProject:
    def test_admin_creates_project(self, admin_token, aurora_client_id):
        r = requests.post(f"{API}/projects", headers=_hdr(admin_token), json={
            "client_id": aurora_client_id,
            "name": "TEST_Project_iter2",
            "status": "in_progress",
        }, timeout=15)
        assert r.status_code == 200, r.text
        proj = r.json()
        assert proj["name"] == "TEST_Project_iter2"
        pid = proj["id"]
        # Verify it appears in list
        r = requests.get(f"{API}/projects", headers=_hdr(admin_token),
                         params={"client_id": aurora_client_id}, timeout=15)
        assert any(p["id"] == pid for p in r.json())
        # Cleanup
        requests.delete(f"{API}/projects/{pid}", headers=_hdr(admin_token), timeout=15)


# ---------- ADMIN: ADD CALENDAR EVENT ----------

class TestAddCalendarEvent:
    def test_admin_creates_event(self, admin_token, aurora_client_id):
        r = requests.post(f"{API}/calendar", headers=_hdr(admin_token), json={
            "client_id": aurora_client_id,
            "title": "TEST_Event_iter2",
            "type": "shoot",
            "date": "2026-02-15",
        }, timeout=15)
        assert r.status_code == 200, r.text
        ev = r.json()
        assert ev["title"] == "TEST_Event_iter2"
        eid = ev["id"]
        r = requests.get(f"{API}/calendar", headers=_hdr(admin_token),
                         params={"client_id": aurora_client_id}, timeout=15)
        assert any(e["id"] == eid for e in r.json())
        # Cleanup
        requests.delete(f"{API}/calendar/{eid}", headers=_hdr(admin_token), timeout=15)
