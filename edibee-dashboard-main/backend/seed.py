"""Seed demo data for Edibee dashboard.
Creates: admin, packages, business client, creator client, team members,
deliverables, projects, invoices, analytics, reports, calendar events, meta ads.

Idempotent: skips if seed marker doc already present.
"""
import os
from datetime import datetime, timezone, timedelta
from bson import ObjectId
from auth import hash_password


async def seed_admin(db):
    """Always-on: ensure admin user exists with env credentials."""
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@edibee.in")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Edibee Admin",
            "role": "admin",
            "team_role": None,
            "permissions": [],
            "assigned_client_ids": [],
            "client_id": None,
            "active": True,
            "created_at": datetime.now(timezone.utc).isoformat(),
        })


async def seed_demo(db):
    """Seed demo data once. Marker doc prevents re-seeding."""
    marker = await db.meta.find_one({"_key": "demo_seeded"})
    if marker:
        return

    now = datetime.now(timezone.utc)

    # ---------------- Packages ----------------
    starter = {
        "name": "Starter",
        "description": "Essential growth essentials for new creators and businesses.",
        "price": 15000,
        "currency": "INR",
        "billing_cycle": "monthly",
        "features": [
            {"key": "reels", "label": "Reels", "type": "quantity", "value": 4},
            {"key": "stories", "label": "Stories", "type": "quantity", "value": 6},
            {"key": "graphics", "label": "Graphics", "type": "quantity", "value": 4},
            {"key": "shoot_days", "label": "Shoot Days", "type": "quantity", "value": 1},
        ],
        "permissions": ["analytics_basic", "deliverables", "invoices", "calendar"],
        "visible": True,
        "created_at": now.isoformat(),
    }
    growth = {
        "name": "Growth",
        "description": "Marketing, reports and richer analytics for scaling brands.",
        "price": 35000,
        "currency": "INR",
        "billing_cycle": "monthly",
        "features": [
            {"key": "reels", "label": "Reels", "type": "quantity", "value": 8},
            {"key": "stories", "label": "Stories", "type": "quantity", "value": 12},
            {"key": "graphics", "label": "Graphics", "type": "quantity", "value": 8},
            {"key": "shoot_days", "label": "Shoot Days", "type": "quantity", "value": 2},
            {"key": "reports", "label": "Monthly Reports", "type": "boolean", "value": True},
        ],
        "permissions": [
            "analytics_basic", "analytics_advanced", "deliverables", "invoices",
            "calendar", "reports", "brand_assets",
        ],
        "visible": True,
        "created_at": now.isoformat(),
    }
    scale = {
        "name": "Scale",
        "description": "Full-stack creative growth with Meta ads and advanced reports.",
        "price": 75000,
        "currency": "INR",
        "billing_cycle": "monthly",
        "features": [
            {"key": "reels", "label": "Reels", "type": "quantity", "value": 12},
            {"key": "stories", "label": "Stories", "type": "quantity", "value": 20},
            {"key": "graphics", "label": "Graphics", "type": "quantity", "value": 12},
            {"key": "shoot_days", "label": "Shoot Days", "type": "quantity", "value": 4},
            {"key": "reports", "label": "Monthly Reports", "type": "boolean", "value": True},
            {"key": "meta_ads", "label": "Meta Ads Management", "type": "boolean", "value": True},
        ],
        "permissions": [
            "analytics_basic", "analytics_advanced", "deliverables", "invoices",
            "calendar", "reports", "brand_assets", "meta_ads", "video_analytics",
            "audience_insights", "competitor_analysis",
        ],
        "visible": True,
        "created_at": now.isoformat(),
    }
    creator_pkg = {
        "name": "Creator Pro",
        "description": "Built for personal-brand creators focused on audience growth.",
        "price": 20000,
        "currency": "INR",
        "billing_cycle": "monthly",
        "features": [
            {"key": "reels", "label": "Reels", "type": "quantity", "value": 10},
            {"key": "stories", "label": "Stories", "type": "quantity", "value": 15},
            {"key": "graphics", "label": "Graphics", "type": "quantity", "value": 4},
            {"key": "shoot_days", "label": "Shoot Days", "type": "quantity", "value": 2},
        ],
        "permissions": ["analytics_basic", "deliverables", "invoices", "calendar", "reports"],
        "visible": True,
        "created_at": now.isoformat(),
    }
    pkg_ids = {}
    for key, pkg in [("starter", starter), ("growth", growth), ("scale", scale), ("creator", creator_pkg)]:
        result = await db.packages.insert_one(pkg)
        pkg_ids[key] = str(result.inserted_id)

    # ---------------- Clients ----------------
    business_client = {
        "business_name": "Aurora Coffee Co.",
        "owner_name": "Rhea Malhotra",
        "email": "rhea@auroracoffee.in",
        "phone": "+91 98765 43210",
        "address": "Bandra West, Mumbai",
        "gst": "27AABCU9603R1ZV",
        "client_type": "business",
        "package_id": pkg_ids["scale"],
        "renewal_date": (now + timedelta(days=18)).date().isoformat(),
        "account_manager": "Edibee Admin",
        "notes": "Premium business client. Monthly campaigns + shoots.",
        "status": "active",
        "permission_overrides": {},
        "member_since": (now - timedelta(days=210)).isoformat(),
        "created_at": now.isoformat(),
    }
    creator_client = {
        "business_name": "Arjun Sehgal",
        "owner_name": "Arjun Sehgal",
        "email": "arjun@creator.in",
        "phone": "+91 99887 12345",
        "address": "Indiranagar, Bangalore",
        "gst": "",
        "client_type": "creator",
        "package_id": pkg_ids["creator"],
        "renewal_date": (now + timedelta(days=9)).date().isoformat(),
        "account_manager": "Edibee Admin",
        "notes": "Lifestyle and fitness creator.",
        "status": "active",
        "permission_overrides": {},
        "member_since": (now - timedelta(days=120)).isoformat(),
        "created_at": now.isoformat(),
    }
    biz_id = str((await db.clients.insert_one(business_client)).inserted_id)
    cr_id = str((await db.clients.insert_one(creator_client)).inserted_id)

    # ---------------- Users (clients + team) ----------------
    await db.users.insert_one({
        "email": "client@aurora.in",
        "password_hash": hash_password("client123"),
        "name": "Rhea Malhotra",
        "role": "client",
        "team_role": None,
        "permissions": [],
        "assigned_client_ids": [],
        "client_id": biz_id,
        "active": True,
        "created_at": now.isoformat(),
    })
    await db.users.insert_one({
        "email": "creator@arjun.in",
        "password_hash": hash_password("creator123"),
        "name": "Arjun Sehgal",
        "role": "client",
        "team_role": None,
        "permissions": [],
        "assigned_client_ids": [],
        "client_id": cr_id,
        "active": True,
        "created_at": now.isoformat(),
    })

    team_definitions = [
        ("editor@edibee.in", "Maya Kapoor", "editor",
         ["view_clients", "view_deliverables", "create_deliverables", "edit_deliverables", "upload_drive_links"]),
        ("writer@edibee.in", "Karan Singh", "script_writer",
         ["view_clients", "view_deliverables", "create_deliverables", "edit_deliverables", "upload_scripts"]),
        ("designer@edibee.in", "Neha Verma", "designer",
         ["view_clients", "view_deliverables", "create_deliverables", "edit_deliverables", "upload_graphics"]),
        ("social@edibee.in", "Aakash Rao", "social_media_manager",
         ["view_clients", "manage_calendar", "edit_analytics", "view_analytics"]),
        ("strategist@edibee.in", "Ishita Khanna", "brand_strategist",
         ["view_clients", "edit_reports", "view_reports", "view_analytics"]),
        ("cinema@edibee.in", "Veer Mehta", "cinematographer",
         ["view_clients", "manage_calendar", "upload_drive_links", "create_deliverables"]),
    ]
    for email, name, role_label, perms in team_definitions:
        await db.users.insert_one({
            "email": email,
            "password_hash": hash_password("team123"),
            "name": name,
            "role": "team",
            "team_role": role_label,
            "permissions": perms,
            "assigned_client_ids": [biz_id, cr_id],
            "client_id": None,
            "active": True,
            "created_at": now.isoformat(),
        })

    # ---------------- Projects ----------------
    projects = [
        ("Aurora Winter Campaign", "shoot", 45, biz_id, ["editor", "cinematographer", "designer"]),
        ("Monthly Reel Series", "editing", 70, biz_id, ["editor", "script_writer"]),
        ("Brand Refresh", "review", 90, biz_id, ["designer", "brand_strategist"]),
        ("Fitness Reels Q4", "editing", 55, cr_id, ["editor", "script_writer"]),
        ("Lifestyle Photoshoot", "planning", 15, cr_id, ["cinematographer", "designer"]),
    ]
    for name, status, progress, cid, team in projects:
        await db.projects.insert_one({
            "client_id": cid, "name": name, "status": status,
            "progress": progress,
            "expected_completion": (now + timedelta(days=10 + progress // 10)).date().isoformat(),
            "assigned_team": team, "notes": "",
            "created_at": now.isoformat(),
        })

    # ---------------- Deliverables ----------------
    biz_deliverables = [
        ("Latte Art Reel", "reel", "completed", 7),
        ("Bean Origin Story Reel", "reel", "completed", 14),
        ("Brew Guide Series Reel", "reel", "completed", 18),
        ("Winter Menu Launch Reel", "reel", "in_progress", 1),
        ("Coffee Cup Holiday Graphic", "graphic", "completed", 5),
        ("Behind The Counter Story Pack", "story", "completed", 9),
        ("Founder Interview Video", "video", "review", 2),
        ("Q4 Brand Shoot Photos", "photo", "completed", 12),
    ]
    for title, cat, status, days_ago in biz_deliverables:
        await db.deliverables.insert_one({
            "client_id": biz_id, "title": title, "category": cat,
            "description": f"{title} delivered to client.",
            "status": status,
            "drive_link": "https://drive.google.com/drive/folders/sample",
            "thumbnail_url": "",
            "deliverable_date": (now - timedelta(days=days_ago)).date().isoformat(),
            "quantity": 1,
            "created_at": (now - timedelta(days=days_ago)).isoformat(),
        })

    cr_deliverables = [
        ("Morning Routine Reel", "reel", "completed", 4),
        ("Gym Routine Reel", "reel", "completed", 10),
        ("Q&A With Followers Reel", "reel", "completed", 16),
        ("Meal Prep Reel", "reel", "in_progress", 1),
        ("Workout Tutorial Story", "story", "completed", 6),
        ("Recipe Carousel Graphic", "graphic", "completed", 11),
    ]
    for title, cat, status, days_ago in cr_deliverables:
        await db.deliverables.insert_one({
            "client_id": cr_id, "title": title, "category": cat,
            "description": f"{title} delivered.",
            "status": status,
            "drive_link": "https://drive.google.com/drive/folders/sample",
            "thumbnail_url": "",
            "deliverable_date": (now - timedelta(days=days_ago)).date().isoformat(),
            "quantity": 1,
            "created_at": (now - timedelta(days=days_ago)).isoformat(),
        })

    # ---------------- Invoices ----------------
    invoices_biz = [
        ("EDB-2026-001", 75000, "paid", 35, 65),
        ("EDB-2026-014", 75000, "paid", 5, 35),
        ("EDB-2026-027", 75000, "pending", -10, 5),
    ]
    for num, amt, status, due_offset, issued_offset in invoices_biz:
        await db.invoices.insert_one({
            "client_id": biz_id,
            "invoice_number": num,
            "invoice_date": (now - timedelta(days=issued_offset)).date().isoformat(),
            "due_date": (now - timedelta(days=due_offset)).date().isoformat(),
            "amount": amt, "gst": amt * 0.18,
            "status": status, "pdf_path": "", "notes": "",
            "created_at": now.isoformat(),
        })
    invoices_cr = [
        ("EDB-2026-006", 20000, "paid", 30, 60),
        ("EDB-2026-019", 20000, "pending", -8, 8),
    ]
    for num, amt, status, due_offset, issued_offset in invoices_cr:
        await db.invoices.insert_one({
            "client_id": cr_id,
            "invoice_number": num,
            "invoice_date": (now - timedelta(days=issued_offset)).date().isoformat(),
            "due_date": (now - timedelta(days=due_offset)).date().isoformat(),
            "amount": amt, "gst": amt * 0.18,
            "status": status, "pdf_path": "", "notes": "",
            "created_at": now.isoformat(),
        })

    # ---------------- Analytics ----------------
    month_key = now.strftime("%Y-%m")
    await db.analytics.insert_one({
        "client_id": biz_id, "month": month_key,
        "views": 2894521, "reach": 1842000, "impressions": 3104500,
        "followers_gained": 4280, "engagement_rate": 7.84,
        "profile_visits": 58200, "website_clicks": 9120,
        "best_reel": {"title": "Latte Art Reel", "views": 524000, "engagement": 9.2},
        "best_post": {"title": "Brand Refresh Announcement", "reach": 320000},
        "audience": {
            "age": [
                {"range": "18-24", "value": 18},
                {"range": "25-34", "value": 42},
                {"range": "35-44", "value": 24},
                {"range": "45-54", "value": 12},
                {"range": "55+", "value": 4},
            ],
            "gender": [
                {"label": "Female", "value": 58}, {"label": "Male", "value": 41}, {"label": "Other", "value": 1},
            ],
            "cities": [
                {"name": "Mumbai", "value": 38}, {"name": "Bengaluru", "value": 22},
                {"name": "Delhi", "value": 18}, {"name": "Pune", "value": 12}, {"name": "Other", "value": 10},
            ],
        },
        "video": {
            "avg_watch_time": 14.2, "hook_rate": 62, "hold_rate": 41, "completion_rate": 28,
            "retention": [
                {"second": 0, "value": 100}, {"second": 3, "value": 86}, {"second": 6, "value": 72},
                {"second": 10, "value": 56}, {"second": 15, "value": 41}, {"second": 20, "value": 31},
                {"second": 30, "value": 22}, {"second": 45, "value": 15},
            ],
        },
        "trend": [
            {"label": "Wk 1", "views": 480000, "reach": 320000},
            {"label": "Wk 2", "views": 620000, "reach": 410000},
            {"label": "Wk 3", "views": 780000, "reach": 510000},
            {"label": "Wk 4", "views": 1014521, "reach": 602000},
        ],
        "updated_at": now.isoformat(),
    })
    await db.analytics.insert_one({
        "client_id": cr_id, "month": month_key,
        "views": 612400, "reach": 384000, "impressions": 720500,
        "followers_gained": 1240, "engagement_rate": 6.12,
        "profile_visits": 18400, "website_clicks": 2210,
        "best_reel": {"title": "Morning Routine Reel", "views": 142000, "engagement": 8.4},
        "best_post": {"title": "Recipe Carousel", "reach": 78000},
        "audience": {},
        "video": {},
        "trend": [
            {"label": "Wk 1", "views": 110000, "reach": 70000},
            {"label": "Wk 2", "views": 142000, "reach": 88000},
            {"label": "Wk 3", "views": 168000, "reach": 110000},
            {"label": "Wk 4", "views": 192400, "reach": 116000},
        ],
        "updated_at": now.isoformat(),
    })

    # ---------------- Reports ----------------
    for month_offset, name in [(0, "Current Month"), (1, "Last Month"), (2, "Two Months Ago")]:
        report_month = (now.replace(day=1) - timedelta(days=month_offset * 30)).strftime("%Y-%m")
        await db.reports.insert_one({
            "client_id": biz_id, "month": report_month,
            "title": f"Performance Report — {report_month}",
            "summary": "Strong month for the brand. Reels drove 64% of total reach. Recommend doubling cinematic content.",
            "sections": [
                {"heading": "Overview", "body": "Total reach up 24% MoM. Engagement steady at 7.8%."},
                {"heading": "Top Performer", "body": "Latte Art Reel led with 524k views and 9.2% engagement."},
                {"heading": "Recommendations", "body": "Increase reel volume to 12/month. Test long-form Q&A."},
            ],
            "pdf_link": "https://drive.google.com/file/d/sample",
            "published": True,
            "created_at": now.isoformat(),
        })
    await db.reports.insert_one({
        "client_id": cr_id, "month": month_key,
        "title": f"Creator Insights — {month_key}",
        "summary": "Steady growth. Morning routine series resonated strongly.",
        "sections": [
            {"heading": "Overview", "body": "Followers up 1,240. Engagement at 6.1%."},
            {"heading": "Recommendations", "body": "Lean into morning routine + meal prep formats."},
        ],
        "pdf_link": "https://drive.google.com/file/d/sample",
        "published": True,
        "created_at": now.isoformat(),
    })

    # ---------------- Calendar ----------------
    cal_events = [
        (biz_id, "Winter Menu Shoot", "shoot", 3),
        (biz_id, "Reel Editing Day", "editing", 4),
        (biz_id, "Holiday Campaign Launch", "campaign", 7),
        (biz_id, "Strategy Meeting", "meeting", 9),
        (biz_id, "Brand Refresh Posting", "posting", 12),
        (cr_id, "Meal Prep Shoot", "shoot", 2),
        (cr_id, "Reel Posting", "posting", 5),
        (cr_id, "Monthly Review Call", "meeting", 8),
    ]
    for cid, title, ev_type, days_ahead in cal_events:
        await db.calendar.insert_one({
            "client_id": cid, "title": title, "type": ev_type,
            "date": (now + timedelta(days=days_ahead)).date().isoformat(),
            "description": "", "assigned_team": [], "status": "scheduled",
            "created_at": now.isoformat(),
        })

    # ---------------- Meta Ads (business only) ----------------
    await db.meta_ads.insert_one({
        "client_id": biz_id,
        "campaign_name": "Winter Menu Launch",
        "status": "active",
        "spend": 84200, "budget": 100000,
        "reach": 412000, "impressions": 891000, "results": 1842,
        "ctr": 2.8, "cpm": 94.5, "cpc": 18.2, "frequency": 2.16,
        "cost_per_result": 45.7, "video_plays": 218000,
        "retention": [
            {"second": 0, "value": 100}, {"second": 3, "value": 78}, {"second": 6, "value": 58},
            {"second": 10, "value": 42}, {"second": 15, "value": 30}, {"second": 25, "value": 18},
        ],
        "audience": {
            "age": [
                {"range": "18-24", "value": 22}, {"range": "25-34", "value": 44},
                {"range": "35-44", "value": 22}, {"range": "45+", "value": 12},
            ]
        },
        "notes": "Driving strong CTR from the 25-34 segment.",
        "start_date": (now - timedelta(days=18)).date().isoformat(),
        "end_date": (now + timedelta(days=12)).date().isoformat(),
        "created_at": now.isoformat(),
    })
    await db.meta_ads.insert_one({
        "client_id": biz_id,
        "campaign_name": "Brand Awareness Q4",
        "status": "completed",
        "spend": 60000, "budget": 60000,
        "reach": 320000, "impressions": 612000, "results": 1102,
        "ctr": 2.2, "cpm": 98.0, "cpc": 22.4, "frequency": 1.91,
        "cost_per_result": 54.4, "video_plays": 142000,
        "retention": [], "audience": {},
        "notes": "Completed campaign with healthy reach.",
        "start_date": (now - timedelta(days=60)).date().isoformat(),
        "end_date": (now - timedelta(days=30)).date().isoformat(),
        "created_at": now.isoformat(),
    })

    # ---------------- Brand Assets (business only) ----------------
    await db.brand_assets.insert_one({
        "client_id": biz_id,
        "logo_link": "https://drive.google.com/drive/folders/sample-logo",
        "guidelines_link": "https://drive.google.com/file/d/sample-guidelines",
        "fonts": [{"name": "Inter", "weight": "Regular/Bold"}, {"name": "Playfair", "weight": "Display"}],
        "colors": [
            {"name": "Aurora Brown", "hex": "#3E2A1F"},
            {"name": "Latte Cream", "hex": "#F4E4CC"},
            {"name": "Espresso", "hex": "#1E1410"},
        ],
        "assets_folder": "https://drive.google.com/drive/folders/sample-assets",
        "raw_files_folder": "https://drive.google.com/drive/folders/sample-raw",
        "product_photos_folder": "https://drive.google.com/drive/folders/sample-photos",
        "updated_at": now.isoformat(),
    })

    # ---------------- Settings ----------------
    await db.settings.insert_one({
        "_key": "global",
        "company_name": "Edibee Creative Growth",
        "company_logo": "",
        "accent_color": "#F5A623",
        "support_email": "hello@edibee.in",
        "support_phone": "+91 99999 99999",
        "gst_percentage": 18,
        "currency": "INR",
        "invoice_prefix": "EDB",
        "invoice_format": "EDB-YYYY-####",
        "footer_text": "Edibee Creative Growth Agency",
        "default_team_permissions": [
            "view_clients", "view_deliverables", "create_deliverables",
            "edit_deliverables", "upload_drive_links",
        ],
    })

    # ---------------- Activity log seed ----------------
    activities = [
        ("Deliverable published", "Latte Art Reel", "system", biz_id, 1),
        ("Invoice uploaded", "EDB-2026-027", "Edibee Admin", biz_id, 5),
        ("Report published", f"Performance Report — {month_key}", "Edibee Admin", biz_id, 2),
        ("Package assigned", "Scale package", "Edibee Admin", biz_id, 8),
        ("Deliverable published", "Morning Routine Reel", "system", cr_id, 4),
    ]
    for action, target, actor, cid, days_ago in activities:
        await db.activities.insert_one({
            "action": action, "target": target, "actor": actor, "client_id": cid,
            "created_at": (now - timedelta(days=days_ago)).isoformat(),
        })

    await db.meta.insert_one({"_key": "demo_seeded", "at": now.isoformat()})
