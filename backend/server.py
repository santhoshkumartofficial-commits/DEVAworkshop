from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import uuid
import logging
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta, date
from typing import List, Optional, Literal

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr

# ---------- Setup ----------
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALGO = "HS256"

app = FastAPI(title="G. DEVA ANTHONI VEHICLES API")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# ---------- Helpers ----------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def hash_password(p: str) -> str:
    return bcrypt.hashpw(p.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(p: str, h: str) -> bool:
    try:
        return bcrypt.checkpw(p.encode("utf-8"), h.encode("utf-8"))
    except Exception:
        return False


def create_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)


async def get_current_user(request: Request) -> dict:
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = auth[7:]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    return user


def strip_id(doc):
    if doc and "_id" in doc:
        doc.pop("_id", None)
    return doc


# ---------- Models ----------
class LoginBody(BaseModel):
    email: EmailStr
    password: str


class EmployeeIn(BaseModel):
    name: str
    phone: str
    designation: str
    salary: float


class AttendanceIn(BaseModel):
    employee_id: str
    date: str  # YYYY-MM-DD
    status: Literal["Present", "Absent", "Half-Day"]


class VehicleIn(BaseModel):
    vehicle_number: str
    customer_name: str
    phone: str
    vehicle_type: Literal["Leyland", "Tata", "Other"]
    complaint_details: str = ""
    date: str  # YYYY-MM-DD


class ComplaintIn(BaseModel):
    vehicle_id: str
    description: str
    mechanic_id: Optional[str] = None
    status: Literal["Pending", "In Progress", "Completed"] = "Pending"


class ComplaintUpdate(BaseModel):
    description: Optional[str] = None
    mechanic_id: Optional[str] = None
    status: Optional[Literal["Pending", "In Progress", "Completed"]] = None


class SparePartIn(BaseModel):
    name: str
    quantity: int
    price: float
    vendor_name: str


class BillServiceItem(BaseModel):
    name: str
    charge: float


class BillSparePartItem(BaseModel):
    name: str
    qty: int
    price: float


class BillIn(BaseModel):
    vehicle_id: Optional[str] = None
    vehicle_number: str
    customer_name: str
    customer_phone: str
    services: List[BillServiceItem] = []
    spare_parts: List[BillSparePartItem] = []
    labour_charges: float = 0
    advance_amount: float = 0
    date: str  # YYYY-MM-DD


class ExpenseIn(BaseModel):
    type: Literal["Fuel", "Salary", "Spare Purchase", "Workshop", "Electricity"]
    amount: float
    description: str = ""
    date: str  # YYYY-MM-DD


# ---------- Auth ----------
@api.post("/auth/login")
async def login(body: LoginBody):
    user = await db.users.find_one({"email": body.email.lower()})
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_token(user["id"], user["email"], user["role"])
    return {
        "token": token,
        "user": {"id": user["id"], "email": user["email"], "name": user["name"], "role": user["role"]},
    }


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user


# ---------- Dashboard ----------
@api.get("/dashboard")
async def dashboard(user: dict = Depends(get_current_user)):
    month_prefix = datetime.now(timezone.utc).strftime("%Y-%m")
    total_vehicles = await db.vehicles.count_documents({})
    total_employees = await db.employees.count_documents({})
    pending_bills = await db.bills.count_documents({"payment_status": {"$in": ["Unpaid", "Partial"]}})

    income_cursor = db.bills.find({"date": {"$regex": f"^{month_prefix}"}}, {"_id": 0})
    monthly_income = 0.0
    async for b in income_cursor:
        monthly_income += float(b.get("advance_amount", 0)) + (
            float(b.get("total_amount", 0)) - float(b.get("pending_amount", 0)) - float(b.get("advance_amount", 0))
        )
    # Simpler: monthly_income = total paid this month = total - pending
    monthly_income = 0.0
    async for b in db.bills.find({"date": {"$regex": f"^{month_prefix}"}}, {"_id": 0}):
        monthly_income += float(b.get("total_amount", 0)) - float(b.get("pending_amount", 0))

    monthly_expenses = 0.0
    async for e in db.expenses.find({"date": {"$regex": f"^{month_prefix}"}}, {"_id": 0}):
        monthly_expenses += float(e.get("amount", 0))

    recent_complaints = await db.complaints.find({}, {"_id": 0}).sort("created_at", -1).to_list(5)

    return {
        "total_vehicles": total_vehicles,
        "total_employees": total_employees,
        "pending_bills": pending_bills,
        "monthly_income": round(monthly_income, 2),
        "monthly_expenses": round(monthly_expenses, 2),
        "recent_complaints": recent_complaints,
    }


# ---------- Employees ----------
@api.get("/employees")
async def list_employees(user: dict = Depends(get_current_user)):
    return await db.employees.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)


@api.post("/employees")
async def create_employee(body: EmployeeIn, user: dict = Depends(get_current_user)):
    doc = body.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["created_at"] = now_iso()
    await db.employees.insert_one(doc)
    return strip_id(doc)


@api.put("/employees/{emp_id}")
async def update_employee(emp_id: str, body: EmployeeIn, user: dict = Depends(get_current_user)):
    res = await db.employees.update_one({"id": emp_id}, {"$set": body.model_dump()})
    if res.matched_count == 0:
        raise HTTPException(404, "Not found")
    return await db.employees.find_one({"id": emp_id}, {"_id": 0})


@api.delete("/employees/{emp_id}")
async def delete_employee(emp_id: str, user: dict = Depends(require_admin)):
    await db.employees.delete_one({"id": emp_id})
    return {"ok": True}


# ---------- Attendance ----------
@api.get("/attendance")
async def list_attendance(date: Optional[str] = None, user: dict = Depends(get_current_user)):
    q = {}
    if date:
        q["date"] = date
    return await db.attendance.find(q, {"_id": 0}).sort("date", -1).to_list(2000)


@api.post("/attendance")
async def mark_attendance(body: AttendanceIn, user: dict = Depends(get_current_user)):
    # Upsert by (employee_id, date)
    insert_only = {
        "id": str(uuid.uuid4()),
        "employee_id": body.employee_id,
        "date": body.date,
        "created_at": now_iso(),
    }
    await db.attendance.update_one(
        {"employee_id": body.employee_id, "date": body.date},
        {"$set": {"status": body.status, "updated_at": now_iso()}, "$setOnInsert": insert_only},
        upsert=True,
    )
    return await db.attendance.find_one(
        {"employee_id": body.employee_id, "date": body.date}, {"_id": 0}
    )


# ---------- Vehicles ----------
@api.get("/vehicles")
async def list_vehicles(search: Optional[str] = None, user: dict = Depends(get_current_user)):
    q = {}
    if search:
        q = {
            "$or": [
                {"vehicle_number": {"$regex": search, "$options": "i"}},
                {"customer_name": {"$regex": search, "$options": "i"}},
                {"phone": {"$regex": search, "$options": "i"}},
            ]
        }
    return await db.vehicles.find(q, {"_id": 0}).sort("created_at", -1).to_list(1000)


@api.post("/vehicles")
async def create_vehicle(body: VehicleIn, user: dict = Depends(get_current_user)):
    doc = body.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["created_at"] = now_iso()
    await db.vehicles.insert_one(doc)
    return strip_id(doc)


@api.get("/vehicles/{vid}/history")
async def vehicle_history(vid: str, user: dict = Depends(get_current_user)):
    vehicle = await db.vehicles.find_one({"id": vid}, {"_id": 0})
    if not vehicle:
        raise HTTPException(404, "Vehicle not found")
    complaints = await db.complaints.find({"vehicle_id": vid}, {"_id": 0}).sort("created_at", -1).to_list(500)
    bills = await db.bills.find({"vehicle_id": vid}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return {"vehicle": vehicle, "complaints": complaints, "bills": bills}


@api.delete("/vehicles/{vid}")
async def delete_vehicle(vid: str, user: dict = Depends(require_admin)):
    await db.vehicles.delete_one({"id": vid})
    return {"ok": True}


# ---------- Complaints ----------
@api.get("/complaints")
async def list_complaints(user: dict = Depends(get_current_user)):
    return await db.complaints.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)


@api.post("/complaints")
async def create_complaint(body: ComplaintIn, user: dict = Depends(get_current_user)):
    vehicle = await db.vehicles.find_one({"id": body.vehicle_id}, {"_id": 0})
    if not vehicle:
        raise HTTPException(404, "Vehicle not found")
    mechanic_name = None
    if body.mechanic_id:
        m = await db.employees.find_one({"id": body.mechanic_id}, {"_id": 0})
        if m:
            mechanic_name = m["name"]
    doc = body.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["vehicle_number"] = vehicle["vehicle_number"]
    doc["mechanic_name"] = mechanic_name
    doc["created_at"] = now_iso()
    doc["updated_at"] = now_iso()
    await db.complaints.insert_one(doc)
    return strip_id(doc)


@api.put("/complaints/{cid}")
async def update_complaint(cid: str, body: ComplaintUpdate, user: dict = Depends(get_current_user)):
    update = {k: v for k, v in body.model_dump().items() if v is not None}
    if "mechanic_id" in update:
        m = await db.employees.find_one({"id": update["mechanic_id"]}, {"_id": 0})
        update["mechanic_name"] = m["name"] if m else None
    update["updated_at"] = now_iso()
    res = await db.complaints.update_one({"id": cid}, {"$set": update})
    if res.matched_count == 0:
        raise HTTPException(404, "Not found")
    return await db.complaints.find_one({"id": cid}, {"_id": 0})


@api.delete("/complaints/{cid}")
async def delete_complaint(cid: str, user: dict = Depends(require_admin)):
    await db.complaints.delete_one({"id": cid})
    return {"ok": True}


# ---------- Spare Parts ----------
@api.get("/spare-parts")
async def list_parts(user: dict = Depends(get_current_user)):
    return await db.spare_parts.find({}, {"_id": 0}).sort("name", 1).to_list(1000)


@api.post("/spare-parts")
async def create_part(body: SparePartIn, user: dict = Depends(get_current_user)):
    doc = body.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["created_at"] = now_iso()
    await db.spare_parts.insert_one(doc)
    return strip_id(doc)


@api.put("/spare-parts/{pid}")
async def update_part(pid: str, body: SparePartIn, user: dict = Depends(get_current_user)):
    res = await db.spare_parts.update_one({"id": pid}, {"$set": body.model_dump()})
    if res.matched_count == 0:
        raise HTTPException(404, "Not found")
    return await db.spare_parts.find_one({"id": pid}, {"_id": 0})


@api.delete("/spare-parts/{pid}")
async def delete_part(pid: str, user: dict = Depends(require_admin)):
    await db.spare_parts.delete_one({"id": pid})
    return {"ok": True}


# ---------- Bills ----------
async def _next_bill_number() -> str:
    counter = await db.counters.find_one_and_update(
        {"_id": "bill"},
        {"$inc": {"seq": 1}},
        upsert=True,
        return_document=True,
    )
    seq = counter["seq"] if counter and "seq" in counter else 1
    year = datetime.now(timezone.utc).strftime("%Y")
    return f"DAV-{year}-{seq:04d}"


@api.get("/bills")
async def list_bills(user: dict = Depends(get_current_user)):
    return await db.bills.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)


@api.get("/bills/{bid}")
async def get_bill(bid: str, user: dict = Depends(get_current_user)):
    bill = await db.bills.find_one({"id": bid}, {"_id": 0})
    if not bill:
        raise HTTPException(404, "Not found")
    return bill


@api.post("/bills")
async def create_bill(body: BillIn, user: dict = Depends(get_current_user)):
    services_total = sum(float(s.charge) for s in body.services)
    parts_total = sum(float(p.qty) * float(p.price) for p in body.spare_parts)
    total = round(services_total + parts_total + float(body.labour_charges), 2)
    advance = float(body.advance_amount)
    pending = round(total - advance, 2)
    if pending < 0:
        pending = 0.0
        advance = total
    status = "Paid" if pending == 0 else ("Partial" if advance > 0 else "Unpaid")

    # Decrement spare parts stock
    for p in body.spare_parts:
        await db.spare_parts.update_one(
            {"name": p.name}, {"$inc": {"quantity": -int(p.qty)}}
        )

    doc = body.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["bill_number"] = await _next_bill_number()
    doc["total_amount"] = total
    doc["advance_amount"] = advance
    doc["pending_amount"] = pending
    doc["payment_status"] = status
    doc["created_at"] = now_iso()
    await db.bills.insert_one(doc)
    return strip_id(doc)


class BillPayment(BaseModel):
    amount: float


@api.post("/bills/{bid}/pay")
async def add_payment(bid: str, body: BillPayment, user: dict = Depends(get_current_user)):
    bill = await db.bills.find_one({"id": bid}, {"_id": 0})
    if not bill:
        raise HTTPException(404, "Not found")
    new_advance = float(bill["advance_amount"]) + float(body.amount)
    total = float(bill["total_amount"])
    if new_advance > total:
        new_advance = total
    pending = round(total - new_advance, 2)
    status = "Paid" if pending == 0 else ("Partial" if new_advance > 0 else "Unpaid")
    await db.bills.update_one(
        {"id": bid},
        {"$set": {"advance_amount": new_advance, "pending_amount": pending, "payment_status": status}},
    )
    return await db.bills.find_one({"id": bid}, {"_id": 0})


@api.delete("/bills/{bid}")
async def delete_bill(bid: str, user: dict = Depends(require_admin)):
    await db.bills.delete_one({"id": bid})
    return {"ok": True}


# ---------- Expenses ----------
@api.get("/expenses")
async def list_expenses(user: dict = Depends(get_current_user)):
    return await db.expenses.find({}, {"_id": 0}).sort("date", -1).to_list(1000)


@api.post("/expenses")
async def create_expense(body: ExpenseIn, user: dict = Depends(get_current_user)):
    doc = body.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["created_at"] = now_iso()
    await db.expenses.insert_one(doc)
    return strip_id(doc)


@api.delete("/expenses/{eid}")
async def delete_expense(eid: str, user: dict = Depends(require_admin)):
    await db.expenses.delete_one({"id": eid})
    return {"ok": True}


# ---------- Reports ----------
@api.get("/reports")
async def reports(period: Literal["daily", "weekly", "monthly"] = "monthly",
                  user: dict = Depends(get_current_user)):
    today = datetime.now(timezone.utc).date()
    if period == "daily":
        start = today
    elif period == "weekly":
        start = today - timedelta(days=7)
    else:
        start = today.replace(day=1)
    start_str = start.isoformat()
    end_str = today.isoformat()

    vehicles_serviced = await db.vehicles.count_documents(
        {"date": {"$gte": start_str, "$lte": end_str}}
    )

    bills = await db.bills.find(
        {"date": {"$gte": start_str, "$lte": end_str}}, {"_id": 0}
    ).to_list(5000)
    total_income = sum(float(b["total_amount"]) - float(b["pending_amount"]) for b in bills)
    pending_payments = sum(float(b["pending_amount"]) for b in bills)

    expenses = await db.expenses.find(
        {"date": {"$gte": start_str, "$lte": end_str}}, {"_id": 0}
    ).to_list(5000)
    total_expenses = sum(float(e["amount"]) for e in expenses)

    # spare usage
    usage = {}
    for b in bills:
        for p in b.get("spare_parts", []):
            key = p["name"]
            usage[key] = usage.get(key, 0) + int(p["qty"])
    spare_usage = [{"name": k, "qty": v} for k, v in sorted(usage.items(), key=lambda x: -x[1])]

    expense_by_type = {}
    for e in expenses:
        expense_by_type[e["type"]] = expense_by_type.get(e["type"], 0) + float(e["amount"])

    return {
        "period": period,
        "start": start_str,
        "end": end_str,
        "vehicles_serviced": vehicles_serviced,
        "total_income": round(total_income, 2),
        "total_expenses": round(total_expenses, 2),
        "pending_payments": round(pending_payments, 2),
        "spare_usage": spare_usage,
        "expense_by_type": [{"type": k, "amount": v} for k, v in expense_by_type.items()],
        "bills": bills,
        "expenses": expenses,
    }


@api.get("/")
async def root():
    return {"service": "G. DEVA ANTHONI VEHICLES API", "status": "ok"}


# ---------- Seeding ----------
async def seed_users():
    admin_email = os.environ["ADMIN_EMAIL"].lower()
    admin_pw = os.environ["ADMIN_PASSWORD"]
    staff_email = os.environ["STAFF_EMAIL"].lower()
    staff_pw = os.environ["STAFF_PASSWORD"]

    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": admin_email,
            "name": "Workshop Admin",
            "role": "admin",
            "password_hash": hash_password(admin_pw),
            "created_at": now_iso(),
        })
    elif not verify_password(admin_pw, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_pw)}},
        )

    existing_staff = await db.users.find_one({"email": staff_email})
    if not existing_staff:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": staff_email,
            "name": "Workshop Staff",
            "role": "staff",
            "password_hash": hash_password(staff_pw),
            "created_at": now_iso(),
        })
    elif not verify_password(staff_pw, existing_staff["password_hash"]):
        await db.users.update_one(
            {"email": staff_email},
            {"$set": {"password_hash": hash_password(staff_pw)}},
        )


async def seed_demo_data():
    if await db.employees.count_documents({}) > 0:
        return  # already seeded

    today = datetime.now(timezone.utc).date()
    iso = lambda d: d.isoformat()

    employees = [
        {"name": "Murugan R", "phone": "9840111222", "designation": "Head Mechanic", "salary": 28000},
        {"name": "Saravanan K", "phone": "9840333444", "designation": "Painter", "salary": 22000},
        {"name": "Vignesh P", "phone": "9840555666", "designation": "Welder", "salary": 24000},
        {"name": "Karthik M", "phone": "9840777888", "designation": "Body Builder", "salary": 26000},
        {"name": "Anbu S", "phone": "9840999000", "designation": "Helper", "salary": 15000},
    ]
    emp_docs = []
    for e in employees:
        d = dict(e)
        d["id"] = str(uuid.uuid4())
        d["created_at"] = now_iso()
        emp_docs.append(d)
    await db.employees.insert_many(emp_docs)

    vehicles = [
        {"vehicle_number": "TN-22-AB-1234", "customer_name": "SRT Logistics", "phone": "9842100100",
         "vehicle_type": "Leyland", "complaint_details": "Clutch slipping under load", "date": iso(today - timedelta(days=2))},
        {"vehicle_number": "TN-09-CD-5678", "customer_name": "Anand Transports", "phone": "9842200200",
         "vehicle_type": "Tata", "complaint_details": "Front body dent and paint", "date": iso(today - timedelta(days=5))},
        {"vehicle_number": "TN-23-EF-4321", "customer_name": "Kumar Cargo", "phone": "9842300300",
         "vehicle_type": "Leyland", "complaint_details": "Brake oil leak", "date": iso(today - timedelta(days=10))},
        {"vehicle_number": "TN-07-GH-8765", "customer_name": "Vinayaga Movers", "phone": "9842400400",
         "vehicle_type": "Tata", "complaint_details": "Welding work on chassis", "date": iso(today - timedelta(days=15))},
    ]
    veh_docs = []
    for v in vehicles:
        d = dict(v)
        d["id"] = str(uuid.uuid4())
        d["created_at"] = now_iso()
        veh_docs.append(d)
    await db.vehicles.insert_many(veh_docs)

    parts = [
        {"name": "Clutch Kit Front", "quantity": 8, "price": 4200, "vendor_name": "TVS Spares"},
        {"name": "Brake Oil (1L)", "quantity": 24, "price": 350, "vendor_name": "Castrol Distributor"},
        {"name": "Clutch Booster", "quantity": 5, "price": 6500, "vendor_name": "Leyland Parts Co."},
        {"name": "Paint - White (5L)", "quantity": 12, "price": 1800, "vendor_name": "Asian Paints"},
        {"name": "Welding Rod (1kg)", "quantity": 30, "price": 280, "vendor_name": "ESAB"},
        {"name": "Engine Oil 15W40", "quantity": 18, "price": 1100, "vendor_name": "HP Lubes"},
    ]
    part_docs = []
    for p in parts:
        d = dict(p)
        d["id"] = str(uuid.uuid4())
        d["created_at"] = now_iso()
        part_docs.append(d)
    await db.spare_parts.insert_many(part_docs)

    head_mechanic = emp_docs[0]
    complaints = [
        {"vehicle_id": veh_docs[0]["id"], "vehicle_number": veh_docs[0]["vehicle_number"],
         "description": "Replace clutch kit and inspect flywheel", "status": "In Progress",
         "mechanic_id": head_mechanic["id"], "mechanic_name": head_mechanic["name"]},
        {"vehicle_id": veh_docs[1]["id"], "vehicle_number": veh_docs[1]["vehicle_number"],
         "description": "Front bumper denting + full paint", "status": "Pending",
         "mechanic_id": emp_docs[1]["id"], "mechanic_name": emp_docs[1]["name"]},
        {"vehicle_id": veh_docs[2]["id"], "vehicle_number": veh_docs[2]["vehicle_number"],
         "description": "Brake oil replacement & line check", "status": "Completed",
         "mechanic_id": head_mechanic["id"], "mechanic_name": head_mechanic["name"]},
        {"vehicle_id": veh_docs[3]["id"], "vehicle_number": veh_docs[3]["vehicle_number"],
         "description": "Chassis cross-member welding", "status": "Completed",
         "mechanic_id": emp_docs[2]["id"], "mechanic_name": emp_docs[2]["name"]},
    ]
    comp_docs = []
    for c in complaints:
        d = dict(c)
        d["id"] = str(uuid.uuid4())
        d["created_at"] = now_iso()
        d["updated_at"] = now_iso()
        comp_docs.append(d)
    await db.complaints.insert_many(comp_docs)

    # Bills
    bill1 = {
        "id": str(uuid.uuid4()),
        "bill_number": await _next_bill_number(),
        "vehicle_id": veh_docs[2]["id"],
        "vehicle_number": veh_docs[2]["vehicle_number"],
        "customer_name": veh_docs[2]["customer_name"],
        "customer_phone": veh_docs[2]["phone"],
        "services": [{"name": "Brake Oil", "charge": 500}, {"name": "Fitting Labour", "charge": 800}],
        "spare_parts": [{"name": "Brake Oil (1L)", "qty": 2, "price": 350}],
        "labour_charges": 600,
        "total_amount": 0,
        "advance_amount": 1500,
        "pending_amount": 0,
        "payment_status": "Partial",
        "date": iso(today - timedelta(days=9)),
        "created_at": now_iso(),
    }
    bill1["total_amount"] = 500 + 800 + (2 * 350) + 600
    bill1["pending_amount"] = bill1["total_amount"] - bill1["advance_amount"]
    bill1["payment_status"] = "Paid" if bill1["pending_amount"] == 0 else ("Partial" if bill1["advance_amount"] > 0 else "Unpaid")

    bill2 = {
        "id": str(uuid.uuid4()),
        "bill_number": await _next_bill_number(),
        "vehicle_id": veh_docs[3]["id"],
        "vehicle_number": veh_docs[3]["vehicle_number"],
        "customer_name": veh_docs[3]["customer_name"],
        "customer_phone": veh_docs[3]["phone"],
        "services": [{"name": "Welding Work", "charge": 2500}, {"name": "Painting Work", "charge": 1800}],
        "spare_parts": [{"name": "Welding Rod (1kg)", "qty": 3, "price": 280},
                        {"name": "Paint - White (5L)", "qty": 1, "price": 1800}],
        "labour_charges": 1200,
        "total_amount": 0,
        "advance_amount": 5000,
        "pending_amount": 0,
        "payment_status": "Partial",
        "date": iso(today - timedelta(days=14)),
        "created_at": now_iso(),
    }
    bill2["total_amount"] = 2500 + 1800 + (3 * 280) + (1 * 1800) + 1200
    bill2["pending_amount"] = bill2["total_amount"] - bill2["advance_amount"]
    bill2["payment_status"] = "Paid" if bill2["pending_amount"] == 0 else ("Partial" if bill2["advance_amount"] > 0 else "Unpaid")

    await db.bills.insert_many([bill1, bill2])

    expenses = [
        {"type": "Fuel", "amount": 3500, "description": "Generator diesel", "date": iso(today - timedelta(days=2))},
        {"type": "Electricity", "amount": 8400, "description": "EB bill", "date": iso(today - timedelta(days=8))},
        {"type": "Spare Purchase", "amount": 22000, "description": "Bulk clutch kits", "date": iso(today - timedelta(days=12))},
        {"type": "Workshop", "amount": 4500, "description": "Tool repair", "date": iso(today - timedelta(days=4))},
        {"type": "Salary", "amount": 115000, "description": "Monthly payroll", "date": iso(today - timedelta(days=18))},
    ]
    exp_docs = []
    for e in expenses:
        d = dict(e)
        d["id"] = str(uuid.uuid4())
        d["created_at"] = now_iso()
        exp_docs.append(d)
    await db.expenses.insert_many(exp_docs)


@app.on_event("startup")
async def on_start():
    await db.users.create_index("email", unique=True)
    await db.vehicles.create_index("vehicle_number")
    await db.bills.create_index("bill_number", unique=True)
    await db.attendance.create_index([("employee_id", 1), ("date", 1)], unique=True)
    await seed_users()
    await seed_demo_data()


@app.on_event("shutdown")
async def on_shutdown():
    client.close()


app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)
