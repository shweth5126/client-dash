"""Pydantic models for Edibee dashboard."""
from typing import Optional, List, Any
from pydantic import BaseModel, EmailStr, Field, ConfigDict
from datetime import datetime


# ---------- Auth / Users ----------
class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str  # admin | team | client
    team_role: Optional[str] = None  # editor, designer, etc.
    permissions: List[str] = []
    assigned_client_ids: List[str] = []
    client_id: Optional[str] = None  # if role == client


class UserUpdate(BaseModel):
    name: Optional[str] = None
    password: Optional[str] = None
    team_role: Optional[str] = None
    permissions: Optional[List[str]] = None
    assigned_client_ids: Optional[List[str]] = None
    active: Optional[bool] = None


# ---------- Clients ----------
class ClientCreate(BaseModel):
    business_name: str
    owner_name: str
    email: EmailStr
    phone: Optional[str] = ""
    address: Optional[str] = ""
    gst: Optional[str] = ""
    client_type: str = "business"  # business | creator
    package_id: Optional[str] = None
    renewal_date: Optional[str] = None
    account_manager: Optional[str] = ""
    notes: Optional[str] = ""
    status: str = "active"
    permission_overrides: dict = Field(default_factory=dict)


class ClientUpdate(BaseModel):
    business_name: Optional[str] = None
    owner_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    gst: Optional[str] = None
    client_type: Optional[str] = None
    package_id: Optional[str] = None
    renewal_date: Optional[str] = None
    account_manager: Optional[str] = None
    notes: Optional[str] = None
    status: Optional[str] = None
    permission_overrides: Optional[dict] = None


# ---------- Packages ----------
class PackageFeature(BaseModel):
    key: str
    label: str
    type: str  # quantity | boolean | text
    value: Any = None  # int for quantity, bool for boolean, str for text


class PackageCreate(BaseModel):
    name: str
    description: str = ""
    price: float = 0
    currency: str = "INR"
    billing_cycle: str = "monthly"
    features: List[PackageFeature] = []
    permissions: List[str] = []  # feature keys the package unlocks (analytics_advanced, meta_ads, reports, etc.)
    visible: bool = True


class PackageUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    currency: Optional[str] = None
    billing_cycle: Optional[str] = None
    features: Optional[List[PackageFeature]] = None
    permissions: Optional[List[str]] = None
    visible: Optional[bool] = None


# ---------- Deliverables ----------
class DeliverableCreate(BaseModel):
    client_id: str
    title: str
    category: str  # reel | graphic | story | video | photo | script | raw
    description: str = ""
    status: str = "in_progress"  # in_progress | review | completed
    drive_link: str = ""
    thumbnail_url: str = ""
    deliverable_date: Optional[str] = None
    quantity: int = 1  # counts against package usage


class DeliverableUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    drive_link: Optional[str] = None
    thumbnail_url: Optional[str] = None
    deliverable_date: Optional[str] = None
    quantity: Optional[int] = None


# ---------- Projects ----------
class ProjectCreate(BaseModel):
    client_id: str
    name: str
    status: str = "planning"  # planning | script | shoot | editing | review | approved | delivered | published
    progress: int = 0
    expected_completion: Optional[str] = None
    assigned_team: List[str] = []
    notes: str = ""


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    status: Optional[str] = None
    progress: Optional[int] = None
    expected_completion: Optional[str] = None
    assigned_team: Optional[List[str]] = None
    notes: Optional[str] = None


# ---------- Calendar ----------
class CalendarEventCreate(BaseModel):
    client_id: str
    title: str
    type: str  # shoot | editing | posting | meeting | campaign | task
    date: str  # ISO date
    description: str = ""
    assigned_team: List[str] = []
    status: str = "scheduled"


class CalendarEventUpdate(BaseModel):
    title: Optional[str] = None
    type: Optional[str] = None
    date: Optional[str] = None
    description: Optional[str] = None
    assigned_team: Optional[List[str]] = None
    status: Optional[str] = None


# ---------- Invoices ----------
class InvoiceCreate(BaseModel):
    client_id: str
    invoice_number: str
    invoice_date: str
    due_date: str
    amount: float
    gst: float = 0
    status: str = "pending"  # paid | pending | overdue
    pdf_path: Optional[str] = ""
    notes: str = ""


class InvoiceUpdate(BaseModel):
    invoice_number: Optional[str] = None
    invoice_date: Optional[str] = None
    due_date: Optional[str] = None
    amount: Optional[float] = None
    gst: Optional[float] = None
    status: Optional[str] = None
    pdf_path: Optional[str] = None
    notes: Optional[str] = None


# ---------- Analytics ----------
class AnalyticsUpdate(BaseModel):
    client_id: str
    month: str  # YYYY-MM
    views: int = 0
    reach: int = 0
    impressions: int = 0
    followers_gained: int = 0
    engagement_rate: float = 0
    profile_visits: int = 0
    website_clicks: int = 0
    best_post: dict = Field(default_factory=dict)
    best_reel: dict = Field(default_factory=dict)
    audience: dict = Field(default_factory=dict)
    video: dict = Field(default_factory=dict)
    trend: list = Field(default_factory=list)


# ---------- Reports ----------
class ReportCreate(BaseModel):
    client_id: str
    month: str  # YYYY-MM
    title: str
    summary: str = ""
    sections: list = Field(default_factory=list)
    pdf_link: str = ""
    published: bool = True


class ReportUpdate(BaseModel):
    title: Optional[str] = None
    summary: Optional[str] = None
    sections: Optional[list] = None
    pdf_link: Optional[str] = None
    published: Optional[bool] = None


# ---------- Meta Ads ----------
class MetaAdCreate(BaseModel):
    client_id: str
    campaign_name: str
    status: str = "active"
    spend: float = 0
    budget: float = 0
    reach: int = 0
    impressions: int = 0
    results: int = 0
    ctr: float = 0
    cpm: float = 0
    cpc: float = 0
    frequency: float = 0
    cost_per_result: float = 0
    video_plays: int = 0
    retention: list = Field(default_factory=list)
    audience: dict = Field(default_factory=dict)
    notes: str = ""
    start_date: Optional[str] = None
    end_date: Optional[str] = None


class MetaAdUpdate(BaseModel):
    campaign_name: Optional[str] = None
    status: Optional[str] = None
    spend: Optional[float] = None
    budget: Optional[float] = None
    reach: Optional[int] = None
    impressions: Optional[int] = None
    results: Optional[int] = None
    ctr: Optional[float] = None
    cpm: Optional[float] = None
    cpc: Optional[float] = None
    frequency: Optional[float] = None
    cost_per_result: Optional[float] = None
    notes: Optional[str] = None


# ---------- Brand Assets ----------
class BrandAssetUpdate(BaseModel):
    client_id: str
    logo_link: str = ""
    guidelines_link: str = ""
    fonts: list = Field(default_factory=list)
    colors: list = Field(default_factory=list)
    assets_folder: str = ""
    raw_files_folder: str = ""
    product_photos_folder: str = ""


# ---------- Settings ----------
class SettingsUpdate(BaseModel):
    company_name: Optional[str] = None
    company_logo: Optional[str] = None
    accent_color: Optional[str] = None
    support_email: Optional[str] = None
    support_phone: Optional[str] = None
    gst_percentage: Optional[float] = None
    currency: Optional[str] = None
    invoice_prefix: Optional[str] = None
    invoice_format: Optional[str] = None
    footer_text: Optional[str] = None
    default_team_permissions: Optional[list] = None
