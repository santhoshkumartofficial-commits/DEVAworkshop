"""End-to-end backend tests for G. DEVA ANTHONI VEHICLES API."""
import os
import datetime
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    # Read from frontend/.env directly as fallback
    try:
        with open("/app/frontend/.env") as f:
            for line in f:
                if line.startswith("REACT_APP_BACKEND_URL="):
                    BASE_URL = line.split("=", 1)[1].strip().rstrip("/")
                    break
    except Exception:
        pass

API = f"{BASE_URL}/api"

ADMIN = {"email": "admin@deva.workshop", "password": "admin@123"}
STAFF = {"email": "staff@deva.workshop", "password": "staff@123"}


# ---------- Fixtures ----------
@pytest.fixture(scope="session")
def admin_token():
    r = requests.post(f"{API}/auth/login", json=ADMIN, timeout=20)
    assert r.status_code == 200, r.text
    return r.json()["token"]


@pytest.fixture(scope="session")
def staff_token():
    r = requests.post(f"{API}/auth/login", json=STAFF, timeout=20)
    assert r.status_code == 200, r.text
    return r.json()["token"]


@pytest.fixture(scope="session")
def admin_h(admin_token):
    return {"Authorization": f"Bearer {admin_token}"}


@pytest.fixture(scope="session")
def staff_h(staff_token):
    return {"Authorization": f"Bearer {staff_token}"}


# ---------- Auth ----------
class TestAuth:
    def test_login_admin(self):
        r = requests.post(f"{API}/auth/login", json=ADMIN, timeout=20)
        assert r.status_code == 200
        data = r.json()
        assert "token" in data and isinstance(data["token"], str)
        assert data["user"]["email"] == ADMIN["email"]
        assert data["user"]["role"] == "admin"

    def test_login_staff(self):
        r = requests.post(f"{API}/auth/login", json=STAFF, timeout=20)
        assert r.status_code == 200
        assert r.json()["user"]["role"] == "staff"

    def test_login_invalid(self):
        r = requests.post(f"{API}/auth/login",
                          json={"email": "x@x.com", "password": "wrong"}, timeout=20)
        assert r.status_code == 401

    def test_me(self, admin_h):
        r = requests.get(f"{API}/auth/me", headers=admin_h, timeout=20)
        assert r.status_code == 200
        assert r.json()["email"] == ADMIN["email"]

    def test_me_no_token(self):
        r = requests.get(f"{API}/auth/me", timeout=20)
        assert r.status_code == 401


# ---------- Dashboard ----------
class TestDashboard:
    def test_dashboard(self, admin_h):
        r = requests.get(f"{API}/dashboard", headers=admin_h, timeout=20)
        assert r.status_code == 200
        d = r.json()
        for k in ["total_vehicles", "total_employees", "pending_bills",
                  "monthly_income", "monthly_expenses", "recent_complaints"]:
            assert k in d
        assert d["total_vehicles"] >= 4
        assert d["total_employees"] >= 5
        assert isinstance(d["recent_complaints"], list)


# ---------- Employees ----------
class TestEmployees:
    def test_list(self, admin_h):
        r = requests.get(f"{API}/employees", headers=admin_h, timeout=20)
        assert r.status_code == 200
        assert len(r.json()) >= 5

    def test_crud_and_admin_only_delete(self, admin_h, staff_h):
        # CREATE
        payload = {"name": "TEST_Emp", "phone": "9000000001",
                   "designation": "Tester", "salary": 10000}
        r = requests.post(f"{API}/employees", headers=admin_h, json=payload, timeout=20)
        assert r.status_code == 200
        emp = r.json()
        eid = emp["id"]
        assert emp["name"] == "TEST_Emp"

        # GET verifies persistence
        lst = requests.get(f"{API}/employees", headers=admin_h, timeout=20).json()
        assert any(e["id"] == eid for e in lst)

        # UPDATE
        payload["salary"] = 12000
        r = requests.put(f"{API}/employees/{eid}", headers=admin_h, json=payload, timeout=20)
        assert r.status_code == 200
        assert r.json()["salary"] == 12000

        # staff cannot delete
        r = requests.delete(f"{API}/employees/{eid}", headers=staff_h, timeout=20)
        assert r.status_code == 403

        # admin deletes
        r = requests.delete(f"{API}/employees/{eid}", headers=admin_h, timeout=20)
        assert r.status_code == 200


# ---------- Attendance ----------
class TestAttendance:
    def test_upsert(self, admin_h):
        emps = requests.get(f"{API}/employees", headers=admin_h, timeout=20).json()
        assert emps
        eid = emps[0]["id"]
        today = datetime.date.today().isoformat()

        r1 = requests.post(f"{API}/attendance", headers=admin_h,
                           json={"employee_id": eid, "date": today, "status": "Present"}, timeout=20)
        assert r1.status_code == 200
        assert r1.json()["status"] == "Present"

        # Re-mark with new status (upsert update)
        r2 = requests.post(f"{API}/attendance", headers=admin_h,
                           json={"employee_id": eid, "date": today, "status": "Half-Day"}, timeout=20)
        assert r2.status_code == 200
        assert r2.json()["status"] == "Half-Day"

        # Should not duplicate
        lst = requests.get(f"{API}/attendance?date={today}", headers=admin_h, timeout=20).json()
        matches = [a for a in lst if a["employee_id"] == eid]
        assert len(matches) == 1
        assert matches[0]["status"] == "Half-Day"


# ---------- Vehicles ----------
class TestVehicles:
    def test_list_search_history(self, admin_h):
        r = requests.get(f"{API}/vehicles", headers=admin_h, timeout=20)
        assert r.status_code == 200
        vehicles = r.json()
        assert len(vehicles) >= 4

        # search
        r = requests.get(f"{API}/vehicles?search=SRT", headers=admin_h, timeout=20)
        assert r.status_code == 200
        assert any("SRT" in v["customer_name"] for v in r.json())

        # history
        vid = vehicles[0]["id"]
        r = requests.get(f"{API}/vehicles/{vid}/history", headers=admin_h, timeout=20)
        assert r.status_code == 200
        h = r.json()
        assert "vehicle" in h and "complaints" in h and "bills" in h

    def test_create(self, admin_h):
        payload = {"vehicle_number": "TN-TEST-9999", "customer_name": "TEST_Cust",
                   "phone": "9111111111", "vehicle_type": "Tata",
                   "complaint_details": "test", "date": datetime.date.today().isoformat()}
        r = requests.post(f"{API}/vehicles", headers=admin_h, json=payload, timeout=20)
        assert r.status_code == 200
        vid = r.json()["id"]
        # cleanup
        requests.delete(f"{API}/vehicles/{vid}", headers=admin_h, timeout=20)


# ---------- Complaints ----------
class TestComplaints:
    def test_create_update_with_invalid_vehicle(self, admin_h):
        r = requests.post(f"{API}/complaints", headers=admin_h,
                          json={"vehicle_id": "nope", "description": "x"}, timeout=20)
        assert r.status_code == 404

    def test_full_flow(self, admin_h):
        vehicles = requests.get(f"{API}/vehicles", headers=admin_h, timeout=20).json()
        emps = requests.get(f"{API}/employees", headers=admin_h, timeout=20).json()
        vid = vehicles[0]["id"]
        eid = emps[0]["id"]

        r = requests.post(f"{API}/complaints", headers=admin_h,
                          json={"vehicle_id": vid, "description": "TEST_complaint",
                                "mechanic_id": eid}, timeout=20)
        assert r.status_code == 200
        c = r.json()
        assert c["vehicle_number"] == vehicles[0]["vehicle_number"]
        assert c["mechanic_name"] == emps[0]["name"]
        cid = c["id"]

        # update status
        r = requests.put(f"{API}/complaints/{cid}", headers=admin_h,
                         json={"status": "In Progress"}, timeout=20)
        assert r.status_code == 200
        assert r.json()["status"] == "In Progress"

        r = requests.put(f"{API}/complaints/{cid}", headers=admin_h,
                         json={"status": "Completed"}, timeout=20)
        assert r.json()["status"] == "Completed"

        # delete
        r = requests.delete(f"{API}/complaints/{cid}", headers=admin_h, timeout=20)
        assert r.status_code == 200


# ---------- Spare Parts ----------
class TestSpareParts:
    def test_list_sorted(self, admin_h):
        r = requests.get(f"{API}/spare-parts", headers=admin_h, timeout=20)
        assert r.status_code == 200
        parts = r.json()
        names = [p["name"] for p in parts]
        assert names == sorted(names)
        assert len(parts) >= 6

    def test_crud(self, admin_h, staff_h):
        payload = {"name": "TEST_Part", "quantity": 5, "price": 100, "vendor_name": "TEST_v"}
        r = requests.post(f"{API}/spare-parts", headers=admin_h, json=payload, timeout=20)
        assert r.status_code == 200
        pid = r.json()["id"]

        payload["quantity"] = 10
        r = requests.put(f"{API}/spare-parts/{pid}", headers=admin_h, json=payload, timeout=20)
        assert r.json()["quantity"] == 10

        # staff cannot delete
        r = requests.delete(f"{API}/spare-parts/{pid}", headers=staff_h, timeout=20)
        assert r.status_code == 403
        r = requests.delete(f"{API}/spare-parts/{pid}", headers=admin_h, timeout=20)
        assert r.status_code == 200


# ---------- Bills ----------
class TestBills:
    def test_create_pay_and_decrement(self, admin_h):
        vehicles = requests.get(f"{API}/vehicles", headers=admin_h, timeout=20).json()
        parts = requests.get(f"{API}/spare-parts", headers=admin_h, timeout=20).json()
        v = vehicles[0]
        p = parts[0]
        initial_qty = p["quantity"]

        payload = {
            "vehicle_id": v["id"], "vehicle_number": v["vehicle_number"],
            "customer_name": v["customer_name"], "customer_phone": v["phone"],
            "services": [{"name": "Svc1", "charge": 500}, {"name": "Svc2", "charge": 200}],
            "spare_parts": [{"name": p["name"], "qty": 1, "price": p["price"]}],
            "labour_charges": 300, "advance_amount": 400,
            "date": datetime.date.today().isoformat(),
        }
        r = requests.post(f"{API}/bills", headers=admin_h, json=payload, timeout=20)
        assert r.status_code == 200, r.text
        b = r.json()
        expected_total = 500 + 200 + (1 * p["price"]) + 300
        assert b["total_amount"] == expected_total
        assert b["pending_amount"] == expected_total - 400
        assert b["payment_status"] == "Partial"
        assert b["bill_number"].startswith("DAV-")
        bid = b["id"]

        # Stock decremented
        parts_after = requests.get(f"{API}/spare-parts", headers=admin_h, timeout=20).json()
        p_after = next(x for x in parts_after if x["name"] == p["name"])
        assert p_after["quantity"] == initial_qty - 1

        # GET single
        r = requests.get(f"{API}/bills/{bid}", headers=admin_h, timeout=20)
        assert r.status_code == 200

        # Pay remainder
        r = requests.post(f"{API}/bills/{bid}/pay", headers=admin_h,
                          json={"amount": b["pending_amount"]}, timeout=20)
        assert r.status_code == 200
        bp = r.json()
        assert bp["pending_amount"] == 0
        assert bp["payment_status"] == "Paid"

        # cleanup
        requests.delete(f"{API}/bills/{bid}", headers=admin_h, timeout=20)


# ---------- Expenses ----------
class TestExpenses:
    def test_list_and_create(self, admin_h, staff_h):
        r = requests.get(f"{API}/expenses", headers=admin_h, timeout=20)
        assert r.status_code == 200
        assert len(r.json()) >= 5

        payload = {"type": "Fuel", "amount": 100, "description": "TEST_",
                   "date": datetime.date.today().isoformat()}
        r = requests.post(f"{API}/expenses", headers=admin_h, json=payload, timeout=20)
        assert r.status_code == 200
        eid = r.json()["id"]

        # staff cannot delete
        r = requests.delete(f"{API}/expenses/{eid}", headers=staff_h, timeout=20)
        assert r.status_code == 403
        r = requests.delete(f"{API}/expenses/{eid}", headers=admin_h, timeout=20)
        assert r.status_code == 200


# ---------- Reports ----------
class TestReports:
    @pytest.mark.parametrize("period", ["daily", "weekly", "monthly"])
    def test_periods(self, admin_h, period):
        r = requests.get(f"{API}/reports?period={period}", headers=admin_h, timeout=20)
        assert r.status_code == 200
        d = r.json()
        for k in ["period", "vehicles_serviced", "total_income", "total_expenses",
                  "pending_payments", "spare_usage", "expense_by_type", "bills", "expenses"]:
            assert k in d
        assert d["period"] == period
