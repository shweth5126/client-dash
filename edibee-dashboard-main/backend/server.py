"""Edibee Dashboard FastAPI backend.

All routes are mounted under /api. Auth is JWT-cookie based.
Roles: admin | team | client. Permission gating uses helpers from auth.py.
"""
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import logging
from datetime import datetime, timezone
from typing import Optional, List

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, UploadFile, File, Form
from fastapi.responses import FileResponse, StreamingResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId

from auth import (
    hash_password, verify_password, create_access_token, create_refresh_token,
    set_auth_cookies, clear_auth_cookies, get_current_user, require_roles,
)
from models import (
    LoginRequest, UserCreate, UserUpdate, ClientCreate, ClientUpdate,
    PackageCreate, PackageUpdate, DeliverableCreate, DeliverableUpdate,
    ProjectCreate, ProjectUpdate, CalendarEventCreate, CalendarEventUpdate,
    InvoiceCreate, InvoiceUpdate, AnalyticsUpdate, ReportCreate, ReportUpdate,
    MetaAdCreate, MetaAdUpdate, BrandAssetUpdate, SettingsUpdate,
)
from seed import seed_admin, seed_demo

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("edibee")

# MongoDB
mongo_url = os.environ["MONGO_URL"]
mongo_client = AsyncIOMotorClient(mongo_url)
db = mongo_client[os.environ["DB_NAME"]]

# Storage layer (pluggable: local disk by default; future R2/S3 implementations
# drop in via STORAGE_BACKEND env var without changing call-sites).
from storage import get_storage  # noqa: E402
storage = get_storage()

app = FastAPI(title="Edibee Dashboard API")
app.state.db = db

# NOTE: Invoice PDFs are intentionally NOT served via a public static mount.
# Every download goes through an authenticated route that enforces role +
# client-access checks. See GET /api/invoices/{invoice_id}/download below.

api = APIRouter(prefix="/api")


# ---------- Helpers ----------
def oid(s: str) -> ObjectId:
    try:
        return ObjectId(s)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid id")


def serialize(doc: dict) -> dict:
    if not doc:
        return doc
    out = dict(doc)
    if "_id" in out:
        out["id"] = str(out.pop("_id"))
    out.pop("password_hash", None)
    return out


def serialize_many(docs: list) -> list:
    return [serialize(d) for d in docs]


async def get_client_id_for_user(user: dict) -> Optional[str]:
    return user.get("client_id")


async def log_activity(action: str, target: str, actor: str, client_id: Optional[str] = None):
    await db.activities.insert_one({
        "action": action, "target": target, "actor": actor,
        "client_id": client_id, "created_at": datetime.now(timezone.utc).isoformat(),
    })


async def can_access_client(user: dict, client_id: str) -> bool:
    if user["role"] == "admin":
        return True
    if user["role"] == "client":
        return user.get("client_id") == client_id
    if user["role"] == "team":
        return client_id in (user.get("assigned_client_ids") or [])
    return False


def _ensure(condition: bool, status: int = 403, detail: str = "Forbidden"):
    if not condition:
        raise HTTPException(status_code=status, detail=detail)


# ============================================================
# AUTH
# ============================================================
@api.post("/auth/login")
async def login(payload: LoginRequest, response: Response):
    email = payload.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not user.get("active", True):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    user_id = str(user["_id"])
    access = create_access_token(user_id, user["email"], user["role"])
    refresh = create_refresh_token(user_id)
    set_auth_cookies(response, access, refresh)
    await log_activity("User login", user["email"], user["email"], user.get("client_id"))
    out = serialize(user)
    out["access_token"] = access
    out["refresh_token"] = refresh
    return out


@api.post("/auth/logout")
async def logout(response: Response, user: dict = Depends(get_current_user)):
    clear_auth_cookies(response)
    return {"ok": True}


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    # Enrich client user with their client doc + package (with per-client overrides applied)
    if user["role"] == "client" and user.get("client_id"):
        client = await db.clients.find_one({"_id": oid(user["client_id"])})
        if client:
            user["client"] = serialize(client)
            if client.get("package_id"):
                pkg = await db.packages.find_one({"_id": oid(client["package_id"])})
                if pkg:
                    base_perms = set(pkg.get("permissions") or [])
                    overrides = client.get("permission_overrides") or {}
                    for perm, state in overrides.items():
                        if state == "grant":
                            base_perms.add(perm)
                        elif state == "revoke":
                            base_perms.discard(perm)
                    pkg["permissions"] = sorted(base_perms)
                    user["package"] = serialize(pkg)
    return user


# ============================================================
# USERS (admin)
# ============================================================
@api.get("/users")
async def list_users(user: dict = Depends(require_roles("admin"))):
    docs = await db.users.find({}).sort("created_at", -1).to_list(1000)
    return serialize_many(docs)


@api.post("/users")
async def create_user(payload: UserCreate, user: dict = Depends(require_roles("admin"))):
    email = payload.email.lower().strip()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email already in use")
    doc = {
        "email": email,
        "password_hash": hash_password(payload.password),
        "name": payload.name, "role": payload.role,
        "team_role": payload.team_role,
        "permissions": payload.permissions,
        "assigned_client_ids": payload.assigned_client_ids,
        "client_id": payload.client_id,
        "active": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    res = await db.users.insert_one(doc)
    doc["_id"] = res.inserted_id
    await log_activity("User created", payload.name, user["email"])
    return serialize(doc)


@api.patch("/users/{user_id}")
async def update_user(user_id: str, payload: UserUpdate, user: dict = Depends(require_roles("admin"))):
    updates = {k: v for k, v in payload.dict().items() if v is not None}
    if "password" in updates:
        updates["password_hash"] = hash_password(updates.pop("password"))
    if updates:
        await db.users.update_one({"_id": oid(user_id)}, {"$set": updates})
    doc = await db.users.find_one({"_id": oid(user_id)})
    return serialize(doc)


@api.delete("/users/{user_id}")
async def delete_user(user_id: str, user: dict = Depends(require_roles("admin"))):
    await db.users.delete_one({"_id": oid(user_id)})
    return {"ok": True}


# ============================================================
# CLIENTS
# ============================================================
@api.get("/clients")
async def list_clients(user: dict = Depends(get_current_user)):
    if user["role"] == "client":
        client = await db.clients.find_one({"_id": oid(user["client_id"])})
        return [serialize(client)] if client else []
    query = {}
    if user["role"] == "team":
        ids = [oid(i) for i in (user.get("assigned_client_ids") or [])]
        query = {"_id": {"$in": ids}}
    docs = await db.clients.find(query).sort("created_at", -1).to_list(1000)
    return serialize_many(docs)


@api.get("/clients/{client_id}")
async def get_client(client_id: str, user: dict = Depends(get_current_user)):
    _ensure(await can_access_client(user, client_id))
    doc = await db.clients.find_one({"_id": oid(client_id)})
    if not doc:
        raise HTTPException(status_code=404, detail="Client not found")
    out = serialize(doc)
    if out.get("package_id"):
        pkg = await db.packages.find_one({"_id": oid(out["package_id"])})
        out["package"] = serialize(pkg) if pkg else None
    return out


@api.post("/clients")
async def create_client(payload: ClientCreate, user: dict = Depends(require_roles("admin"))):
    doc = payload.dict()
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    doc["member_since"] = doc["created_at"]
    res = await db.clients.insert_one(doc)
    doc["_id"] = res.inserted_id
    await log_activity("Client created", payload.business_name, user["email"], str(res.inserted_id))
    return serialize(doc)


@api.patch("/clients/{client_id}")
async def update_client(client_id: str, payload: ClientUpdate, user: dict = Depends(require_roles("admin"))):
    updates = {k: v for k, v in payload.dict().items() if v is not None}
    if updates:
        await db.clients.update_one({"_id": oid(client_id)}, {"$set": updates})
    doc = await db.clients.find_one({"_id": oid(client_id)})
    await log_activity("Client updated", doc.get("business_name", ""), user["email"], client_id)
    return serialize(doc)


@api.delete("/clients/{client_id}")
async def delete_client(client_id: str, user: dict = Depends(require_roles("admin"))):
    await db.clients.delete_one({"_id": oid(client_id)})
    return {"ok": True}


# ============================================================
# PACKAGES
# ============================================================
@api.get("/packages")
async def list_packages(user: dict = Depends(get_current_user)):
    docs = await db.packages.find({}).sort("price", 1).to_list(100)
    return serialize_many(docs)


@api.post("/packages")
async def create_package(payload: PackageCreate, user: dict = Depends(require_roles("admin"))):
    doc = payload.dict()
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    res = await db.packages.insert_one(doc)
    doc["_id"] = res.inserted_id
    await log_activity("Package created", payload.name, user["email"])
    return serialize(doc)


@api.patch("/packages/{package_id}")
async def update_package(package_id: str, payload: PackageUpdate, user: dict = Depends(require_roles("admin"))):
    updates = {k: v for k, v in payload.dict().items() if v is not None}
    if updates:
        await db.packages.update_one({"_id": oid(package_id)}, {"$set": updates})
    doc = await db.packages.find_one({"_id": oid(package_id)})
    return serialize(doc)


@api.delete("/packages/{package_id}")
async def delete_package(package_id: str, user: dict = Depends(require_roles("admin"))):
    await db.packages.delete_one({"_id": oid(package_id)})
    return {"ok": True}


# ============================================================
# DELIVERABLES
# ============================================================
@api.get("/deliverables")
async def list_deliverables(client_id: Optional[str] = None, user: dict = Depends(get_current_user)):
    query = {}
    if user["role"] == "client":
        query["client_id"] = user["client_id"]
    elif client_id:
        _ensure(await can_access_client(user, client_id))
        query["client_id"] = client_id
    elif user["role"] == "team":
        query["client_id"] = {"$in": user.get("assigned_client_ids", [])}
    docs = await db.deliverables.find(query).sort("created_at", -1).to_list(1000)
    return serialize_many(docs)


@api.post("/deliverables")
async def create_deliverable(payload: DeliverableCreate, user: dict = Depends(get_current_user)):
    _ensure(user["role"] in ("admin", "team"))
    doc = payload.dict()
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    res = await db.deliverables.insert_one(doc)
    doc["_id"] = res.inserted_id
    await log_activity("Deliverable published", payload.title, user["email"], payload.client_id)
    return serialize(doc)


@api.patch("/deliverables/{deliverable_id}")
async def update_deliverable(deliverable_id: str, payload: DeliverableUpdate, user: dict = Depends(get_current_user)):
    _ensure(user["role"] in ("admin", "team"))
    updates = {k: v for k, v in payload.dict().items() if v is not None}
    if updates:
        await db.deliverables.update_one({"_id": oid(deliverable_id)}, {"$set": updates})
    return serialize(await db.deliverables.find_one({"_id": oid(deliverable_id)}))


@api.delete("/deliverables/{deliverable_id}")
async def delete_deliverable(deliverable_id: str, user: dict = Depends(require_roles("admin"))):
    await db.deliverables.delete_one({"_id": oid(deliverable_id)})
    return {"ok": True}


# ============================================================
# PROJECTS
# ============================================================
@api.get("/projects")
async def list_projects(client_id: Optional[str] = None, user: dict = Depends(get_current_user)):
    query = {}
    if user["role"] == "client":
        query["client_id"] = user["client_id"]
    elif client_id:
        _ensure(await can_access_client(user, client_id))
        query["client_id"] = client_id
    elif user["role"] == "team":
        query["client_id"] = {"$in": user.get("assigned_client_ids", [])}
    docs = await db.projects.find(query).sort("created_at", -1).to_list(500)
    return serialize_many(docs)


@api.post("/projects")
async def create_project(payload: ProjectCreate, user: dict = Depends(get_current_user)):
    _ensure(user["role"] in ("admin", "team"))
    doc = payload.dict()
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    res = await db.projects.insert_one(doc)
    doc["_id"] = res.inserted_id
    return serialize(doc)


@api.patch("/projects/{project_id}")
async def update_project(project_id: str, payload: ProjectUpdate, user: dict = Depends(get_current_user)):
    _ensure(user["role"] in ("admin", "team"))
    updates = {k: v for k, v in payload.dict().items() if v is not None}
    if updates:
        await db.projects.update_one({"_id": oid(project_id)}, {"$set": updates})
    return serialize(await db.projects.find_one({"_id": oid(project_id)}))


@api.delete("/projects/{project_id}")
async def delete_project(project_id: str, user: dict = Depends(require_roles("admin"))):
    await db.projects.delete_one({"_id": oid(project_id)})
    return {"ok": True}


# ============================================================
# CALENDAR
# ============================================================
@api.get("/calendar")
async def list_calendar(client_id: Optional[str] = None, user: dict = Depends(get_current_user)):
    query = {}
    if user["role"] == "client":
        query["client_id"] = user["client_id"]
    elif client_id:
        _ensure(await can_access_client(user, client_id))
        query["client_id"] = client_id
    elif user["role"] == "team":
        query["client_id"] = {"$in": user.get("assigned_client_ids", [])}
    docs = await db.calendar.find(query).sort("date", 1).to_list(500)
    return serialize_many(docs)


@api.post("/calendar")
async def create_event(payload: CalendarEventCreate, user: dict = Depends(get_current_user)):
    _ensure(user["role"] in ("admin", "team"))
    doc = payload.dict()
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    res = await db.calendar.insert_one(doc)
    doc["_id"] = res.inserted_id
    return serialize(doc)


@api.patch("/calendar/{event_id}")
async def update_event(event_id: str, payload: CalendarEventUpdate, user: dict = Depends(get_current_user)):
    _ensure(user["role"] in ("admin", "team"))
    updates = {k: v for k, v in payload.dict().items() if v is not None}
    if updates:
        await db.calendar.update_one({"_id": oid(event_id)}, {"$set": updates})
    return serialize(await db.calendar.find_one({"_id": oid(event_id)}))


@api.delete("/calendar/{event_id}")
async def delete_event(event_id: str, user: dict = Depends(require_roles("admin"))):
    await db.calendar.delete_one({"_id": oid(event_id)})
    return {"ok": True}


# ============================================================
# INVOICES
# ============================================================
@api.get("/invoices")
async def list_invoices(client_id: Optional[str] = None, user: dict = Depends(get_current_user)):
    query = {}
    if user["role"] == "client":
        query["client_id"] = user["client_id"]
    elif client_id:
        _ensure(await can_access_client(user, client_id))
        query["client_id"] = client_id
    elif user["role"] == "team":
        query["client_id"] = {"$in": user.get("assigned_client_ids", [])}
    docs = await db.invoices.find(query).sort("invoice_date", -1).to_list(500)
    return serialize_many(docs)


@api.post("/invoices")
async def create_invoice(payload: InvoiceCreate, user: dict = Depends(require_roles("admin"))):
    doc = payload.dict()
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    res = await db.invoices.insert_one(doc)
    doc["_id"] = res.inserted_id
    await log_activity("Invoice uploaded", payload.invoice_number, user["email"], payload.client_id)
    return serialize(doc)


@api.patch("/invoices/{invoice_id}")
async def update_invoice(invoice_id: str, payload: InvoiceUpdate, user: dict = Depends(require_roles("admin"))):
    updates = {k: v for k, v in payload.dict().items() if v is not None}
    if updates:
        await db.invoices.update_one({"_id": oid(invoice_id)}, {"$set": updates})
    return serialize(await db.invoices.find_one({"_id": oid(invoice_id)}))


@api.delete("/invoices/{invoice_id}")
async def delete_invoice(invoice_id: str, user: dict = Depends(require_roles("admin"))):
    await db.invoices.delete_one({"_id": oid(invoice_id)})
    return {"ok": True}


@api.post("/invoices/{invoice_id}/upload")
async def upload_invoice_pdf(invoice_id: str, file: UploadFile = File(...), user: dict = Depends(require_roles("admin"))):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files allowed")
    inv = await db.invoices.find_one({"_id": oid(invoice_id)})
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    content = await file.read()
    key = f"invoices/{invoice_id}.pdf"
    await storage.save(key, content, content_type="application/pdf")
    await db.invoices.update_one({"_id": oid(invoice_id)}, {"$set": {"pdf_key": key, "pdf_filename": file.filename}})
    return {"ok": True, "pdf_key": key}


@api.get("/invoices/{invoice_id}/download")
async def download_invoice_pdf(invoice_id: str, user: dict = Depends(get_current_user)):
    """Private invoice download — only the invoice's client and authorized team/admin can fetch."""
    inv = await db.invoices.find_one({"_id": oid(invoice_id)})
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if not await can_access_client(user, str(inv["client_id"])):
        raise HTTPException(status_code=403, detail="Forbidden")
    key = inv.get("pdf_key") or ""
    if not key:
        raise HTTPException(status_code=404, detail="No PDF uploaded for this invoice")
    try:
        data, ctype = await storage.read(key)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="File missing on storage")
    filename = inv.get("pdf_filename") or f"{inv.get('invoice_number', 'invoice')}.pdf"
    return Response(
        content=data,
        media_type=ctype,
        headers={"Content-Disposition": f'inline; filename="{filename}"'},
    )


# ============================================================
# ANALYTICS
# ============================================================
@api.get("/analytics")
async def get_analytics(client_id: Optional[str] = None, month: Optional[str] = None, user: dict = Depends(get_current_user)):
    query = {}
    if user["role"] == "client":
        query["client_id"] = user["client_id"]
    elif client_id:
        _ensure(await can_access_client(user, client_id))
        query["client_id"] = client_id
    if month:
        query["month"] = month
    docs = await db.analytics.find(query).sort("month", -1).to_list(50)
    return serialize_many(docs)


@api.post("/analytics")
async def upsert_analytics(payload: AnalyticsUpdate, user: dict = Depends(get_current_user)):
    _ensure(user["role"] == "admin" or "edit_analytics" in (user.get("permissions") or []))
    doc = payload.dict()
    doc["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.analytics.update_one(
        {"client_id": payload.client_id, "month": payload.month},
        {"$set": doc}, upsert=True,
    )
    return serialize(await db.analytics.find_one({"client_id": payload.client_id, "month": payload.month}))


# ============================================================
# REPORTS
# ============================================================
@api.get("/reports")
async def list_reports(client_id: Optional[str] = None, user: dict = Depends(get_current_user)):
    query = {}
    if user["role"] == "client":
        query["client_id"] = user["client_id"]
    elif client_id:
        _ensure(await can_access_client(user, client_id))
        query["client_id"] = client_id
    elif user["role"] == "team":
        query["client_id"] = {"$in": user.get("assigned_client_ids", [])}
    docs = await db.reports.find(query).sort("month", -1).to_list(200)
    return serialize_many(docs)


@api.post("/reports")
async def create_report(payload: ReportCreate, user: dict = Depends(get_current_user)):
    _ensure(user["role"] == "admin" or "edit_reports" in (user.get("permissions") or []))
    doc = payload.dict()
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    res = await db.reports.insert_one(doc)
    doc["_id"] = res.inserted_id
    await log_activity("Report published", payload.title, user["email"], payload.client_id)
    return serialize(doc)


@api.patch("/reports/{report_id}")
async def update_report(report_id: str, payload: ReportUpdate, user: dict = Depends(get_current_user)):
    _ensure(user["role"] == "admin" or "edit_reports" in (user.get("permissions") or []))
    updates = {k: v for k, v in payload.dict().items() if v is not None}
    if updates:
        await db.reports.update_one({"_id": oid(report_id)}, {"$set": updates})
    return serialize(await db.reports.find_one({"_id": oid(report_id)}))


@api.delete("/reports/{report_id}")
async def delete_report(report_id: str, user: dict = Depends(require_roles("admin"))):
    await db.reports.delete_one({"_id": oid(report_id)})
    return {"ok": True}


# ============================================================
# META ADS
# ============================================================
@api.get("/meta-ads")
async def list_meta_ads(client_id: Optional[str] = None, user: dict = Depends(get_current_user)):
    query = {}
    if user["role"] == "client":
        query["client_id"] = user["client_id"]
    elif client_id:
        _ensure(await can_access_client(user, client_id))
        query["client_id"] = client_id
    elif user["role"] == "team":
        query["client_id"] = {"$in": user.get("assigned_client_ids", [])}
    docs = await db.meta_ads.find(query).sort("created_at", -1).to_list(200)
    return serialize_many(docs)


@api.post("/meta-ads")
async def create_meta_ad(payload: MetaAdCreate, user: dict = Depends(require_roles("admin"))):
    doc = payload.dict()
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    res = await db.meta_ads.insert_one(doc)
    doc["_id"] = res.inserted_id
    return serialize(doc)


@api.patch("/meta-ads/{ad_id}")
async def update_meta_ad(ad_id: str, payload: MetaAdUpdate, user: dict = Depends(require_roles("admin"))):
    updates = {k: v for k, v in payload.dict().items() if v is not None}
    if updates:
        await db.meta_ads.update_one({"_id": oid(ad_id)}, {"$set": updates})
    return serialize(await db.meta_ads.find_one({"_id": oid(ad_id)}))


@api.delete("/meta-ads/{ad_id}")
async def delete_meta_ad(ad_id: str, user: dict = Depends(require_roles("admin"))):
    await db.meta_ads.delete_one({"_id": oid(ad_id)})
    return {"ok": True}


# ============================================================
# BRAND ASSETS
# ============================================================
@api.get("/brand-assets/{client_id}")
async def get_brand_assets(client_id: str, user: dict = Depends(get_current_user)):
    _ensure(await can_access_client(user, client_id))
    doc = await db.brand_assets.find_one({"client_id": client_id})
    return serialize(doc) if doc else None


@api.post("/brand-assets")
async def upsert_brand_assets(payload: BrandAssetUpdate, user: dict = Depends(require_roles("admin"))):
    doc = payload.dict()
    doc["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.brand_assets.update_one({"client_id": payload.client_id}, {"$set": doc}, upsert=True)
    return serialize(await db.brand_assets.find_one({"client_id": payload.client_id}))


# ============================================================
# ACTIVITIES
# ============================================================
@api.get("/activities")
async def list_activities(client_id: Optional[str] = None, limit: int = 30, user: dict = Depends(get_current_user)):
    query = {}
    if user["role"] == "client":
        query["client_id"] = user["client_id"]
    elif client_id:
        _ensure(await can_access_client(user, client_id))
        query["client_id"] = client_id
    elif user["role"] == "team":
        query["client_id"] = {"$in": user.get("assigned_client_ids", [])}
    docs = await db.activities.find(query).sort("created_at", -1).to_list(limit)
    return serialize_many(docs)


# ============================================================
# SETTINGS
# ============================================================
@api.get("/settings")
async def get_settings(user: dict = Depends(get_current_user)):
    doc = await db.settings.find_one({"_key": "global"})
    if not doc:
        return {}
    return serialize(doc)


@api.patch("/settings")
async def update_settings(payload: SettingsUpdate, user: dict = Depends(require_roles("admin"))):
    updates = {k: v for k, v in payload.dict().items() if v is not None}
    if updates:
        await db.settings.update_one({"_key": "global"}, {"$set": updates}, upsert=True)
    return serialize(await db.settings.find_one({"_key": "global"}))


# ============================================================
# DASHBOARD STATS
# ============================================================
@api.get("/stats/admin")
async def admin_stats(user: dict = Depends(require_roles("admin"))):
    total_clients = await db.clients.count_documents({})
    active_clients = await db.clients.count_documents({"status": "active"})
    inactive_clients = total_clients - active_clients
    projects_running = await db.projects.count_documents({"status": {"$nin": ["delivered", "published"]}})
    pending_invoices = await db.invoices.count_documents({"status": "pending"})
    overdue_invoices = await db.invoices.count_documents({"status": "overdue"})

    # Monthly revenue (sum of paid invoices this month, simple approximation)
    now = datetime.now(timezone.utc)
    month_prefix = now.strftime("%Y-%m")
    paid_cursor = db.invoices.find({"status": "paid", "invoice_date": {"$regex": f"^{month_prefix}"}})
    paid_docs = await paid_cursor.to_list(1000)
    monthly_revenue = sum(d.get("amount", 0) for d in paid_docs)

    pending_amount = 0
    pending_docs = await db.invoices.find({"status": "pending"}).to_list(1000)
    pending_amount = sum(d.get("amount", 0) for d in pending_docs)

    # Today's deliverables
    today = now.date().isoformat()
    todays_deliverables = await db.deliverables.count_documents({"deliverable_date": today})

    # Upcoming shoots (next 7 days)
    from datetime import timedelta as _td
    end = (now + _td(days=7)).date().isoformat()
    upcoming_shoots = await db.calendar.count_documents({"type": "shoot", "date": {"$gte": today, "$lte": end}})

    return {
        "total_clients": total_clients,
        "active_clients": active_clients,
        "inactive_clients": inactive_clients,
        "projects_running": projects_running,
        "pending_invoices": pending_invoices,
        "overdue_invoices": overdue_invoices,
        "monthly_revenue": monthly_revenue,
        "pending_amount": pending_amount,
        "todays_deliverables": todays_deliverables,
        "upcoming_shoots": upcoming_shoots,
    }


# ============================================================
# Mount router & startup
# ============================================================
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def on_startup():
    # Indexes
    await db.users.create_index("email", unique=True)
    await db.clients.create_index("email")
    await db.deliverables.create_index("client_id")
    await db.invoices.create_index("client_id")
    await db.analytics.create_index([("client_id", 1), ("month", 1)])
    await db.calendar.create_index("client_id")
    await db.activities.create_index([("client_id", 1), ("created_at", -1)])
    # Seed
    await seed_admin(db)
    await seed_demo(db)
    logger.info("Edibee backend ready.")


@app.on_event("shutdown")
async def on_shutdown():
    mongo_client.close()
