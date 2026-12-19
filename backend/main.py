from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List, Literal
from datetime import date
import sqlite3, json

DB_PATH = "cs_venue.db"
app = FastAPI(title="CS Venue Management API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

VENUES = [
    {"name": "CS Hall", "capacity": 400},
    {"name": "CS Auditorium", "capacity": 400},
    {"name": "Pergola", "capacity": 100},
    {"name": "Multipurpose Hall", "capacity": 100},
]
PERIODS = [
    (1,"8:30 AM","9:10 AM"),(2,"9:10 AM","9:50 AM"),(3,"9:50 AM","10:30 AM"),
    (4,"10:30 AM","11:10 AM"),(5,"11:10 AM","11:50 AM"),(6,"11:50 AM","12:30 PM"),
    (7,"12:30 PM","1:10 PM"),(8,"1:10 PM","1:50 PM"),(9,"1:50 PM","2:30 PM"),
    (10,"2:30 PM","3:10 PM"),(11,"3:10 PM","3:50 PM"),(12,"3:50 PM","4:30 PM")
]
APPROVAL_STAGES = ["Initial Approval", "Subject Head", "Principal", "Event Coordinator"]


def connect():
    con = sqlite3.connect(DB_PATH)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys = ON")
    return con


def init_db():
    with connect() as con:
        con.executescript("""
        CREATE TABLE IF NOT EXISTS venues (id INTEGER PRIMARY KEY, name TEXT UNIQUE NOT NULL, capacity INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS bookings (
            id INTEGER PRIMARY KEY AUTOINCREMENT, teacher_name TEXT NOT NULL, department TEXT NOT NULL,
            event_name TEXT NOT NULL, description TEXT, venue TEXT NOT NULL, booking_type TEXT NOT NULL,
            attendance INTEGER NOT NULL, status TEXT NOT NULL, needs_mic INTEGER NOT NULL DEFAULT 0,
            mic_quantity INTEGER NOT NULL DEFAULT 0, needs_chairs INTEGER NOT NULL DEFAULT 0,
            chair_quantity INTEGER NOT NULL DEFAULT 0, notes TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS booking_periods (
            id INTEGER PRIMARY KEY AUTOINCREMENT, booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
            event_date TEXT NOT NULL, period_number INTEGER NOT NULL, start_time TEXT NOT NULL, end_time TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS approvals (
            id INTEGER PRIMARY KEY AUTOINCREMENT, booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
            stage TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Pending', reviewer TEXT, remarks TEXT,
            updated_at TEXT, UNIQUE(booking_id, stage)
        );
        CREATE TABLE IF NOT EXISTS arrangements (
            id INTEGER PRIMARY KEY AUTOINCREMENT, booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
            resource_type TEXT NOT NULL, quantity INTEGER NOT NULL DEFAULT 0, acknowledgement TEXT NOT NULL DEFAULT 'Awaiting Acknowledgement',
            completion TEXT NOT NULL DEFAULT 'Not Started', coordinator TEXT, notes TEXT,
            UNIQUE(booking_id, resource_type)
        );
        CREATE TABLE IF NOT EXISTS notifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT, booking_id INTEGER REFERENCES bookings(id) ON DELETE CASCADE,
            message TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP, is_read INTEGER NOT NULL DEFAULT 0
        );
        """)
        for venue in VENUES:
            con.execute("INSERT OR IGNORE INTO venues(name, capacity) VALUES(?,?)", (venue["name"], venue["capacity"]))

init_db()

class DaySelection(BaseModel):
    date: date
    periods: List[int] = Field(min_length=1)

class BookingCreate(BaseModel):
    teacher_name: str = Field(min_length=2, max_length=100)
    department: str = Field(min_length=2, max_length=80)
    event_name: str = Field(min_length=2, max_length=150)
    description: str = ""
    venue: str
    booking_type: Literal["Period-wise", "Day-wise", "Multi-day"]
    attendance: int = Field(gt=0)
    days: List[DaySelection] = Field(min_length=1)
    needs_mic: bool = False
    mic_quantity: int = Field(default=0, ge=0)
    needs_chairs: bool = False
    chair_quantity: int = Field(default=0, ge=0)
    notes: str = ""

class ApprovalUpdate(BaseModel):
    reviewer: str = Field(min_length=2, max_length=100)
    decision: Literal["Approved", "Rejected"]
    remarks: str = ""

class ArrangementUpdate(BaseModel):
    coordinator: str = Field(min_length=2, max_length=100)
    acknowledgement: Optional[Literal["Acknowledged", "Declined"]] = None
    completion: Optional[Literal["In Progress", "Confirmed", "Issue Reported"]] = None
    notes: str = ""


def rowdict(row): return dict(row) if row else None

def booking_detail(con, booking_id):
    b = con.execute("SELECT * FROM bookings WHERE id=?", (booking_id,)).fetchone()
    if not b: return None
    result = dict(b)
    result["days"] = {}
    for p in con.execute("SELECT event_date, period_number, start_time, end_time FROM booking_periods WHERE booking_id=? ORDER BY event_date, period_number", (booking_id,)):
        result["days"].setdefault(p["event_date"], []).append({"period":p["period_number"],"start":p["start_time"],"end":p["end_time"]})
    result["approvals"] = [dict(x) for x in con.execute("SELECT stage,status,reviewer,remarks,updated_at FROM approvals WHERE booking_id=? ORDER BY id", (booking_id,))]
    result["arrangements"] = [dict(x) for x in con.execute("SELECT resource_type,quantity,acknowledgement,completion,coordinator,notes FROM arrangements WHERE booking_id=?", (booking_id,))]
    return result

@app.get("/")
def root(): return {"message":"CS Venue Management API is running", "docs":"/docs"}

@app.get("/health")
def health(): return {"status":"ok", "database":DB_PATH}

@app.get("/api/venues")
def get_venues():
    with connect() as con: return [dict(r) for r in con.execute("SELECT * FROM venues ORDER BY id")]

@app.get("/api/periods")
def get_periods():
    return [{"period":n,"start":s,"end":e} for n,s,e in PERIODS]

@app.post("/api/bookings", status_code=201)
def create_booking(data: BookingCreate):
    with connect() as con:
        venue = con.execute("SELECT * FROM venues WHERE name=?", (data.venue,)).fetchone()
        if not venue: raise HTTPException(400, "Please select a valid venue.")
        if data.attendance > venue["capacity"]: raise HTTPException(400, f"Attendance exceeds {data.venue} capacity ({venue['capacity']}).")
        if data.booking_type == "Period-wise" and len(data.days) != 1: raise HTTPException(400, "Period-wise booking must contain exactly one date.")
        if data.booking_type == "Day-wise" and len(data.days) != 1: raise HTTPException(400, "Day-wise booking must contain exactly one date.")
        if data.booking_type == "Day-wise": data.days[0].periods = list(range(1,13))
        seen = set()
        for day in data.days:
            if day.date < date.today(): raise HTTPException(400, "Past dates cannot be booked.")
            if len(set(day.periods)) != len(day.periods): raise HTTPException(400, "A period has been selected more than once.")
            for n in day.periods:
                if n < 1 or n > 12: raise HTTPException(400, "Periods must be between 1 and 12.")
                key=(day.date.isoformat(),n)
                if key in seen: raise HTTPException(400, "Duplicate date and period selection.")
                seen.add(key)
                conflict = con.execute("""SELECT b.id,b.event_name FROM booking_periods p JOIN bookings b ON b.id=p.booking_id
                    WHERE b.venue=? AND p.event_date=? AND p.period_number=? AND b.status='Approved'""", (data.venue,key[0],n)).fetchone()
                if conflict: raise HTTPException(409, f"This venue is already booked for {key[0]}, Period {n}.")
        cur = con.execute("""INSERT INTO bookings(teacher_name,department,event_name,description,venue,booking_type,attendance,status,needs_mic,mic_quantity,needs_chairs,chair_quantity,notes)
            VALUES(?,?,?,?,?,?,?,'Pending Initial Approval',?,?,?,?,?)""", (data.teacher_name,data.department,data.event_name,data.description,data.venue,data.booking_type,data.attendance,int(data.needs_mic),data.mic_quantity,int(data.needs_chairs),data.chair_quantity,data.notes))
        booking_id=cur.lastrowid
        for day in data.days:
            for n in sorted(day.periods):
                _,start,end=PERIODS[n-1]
                con.execute("INSERT INTO booking_periods(booking_id,event_date,period_number,start_time,end_time) VALUES(?,?,?,?,?)",(booking_id,day.date.isoformat(),n,start,end))
        for stage in APPROVAL_STAGES: con.execute("INSERT INTO approvals(booking_id,stage,status) VALUES(?,?,'Pending')",(booking_id,stage))
        con.execute("INSERT INTO notifications(booking_id,message) VALUES(?,?)",(booking_id,f"New booking application submitted: {data.event_name}"))
        con.commit()
        return booking_detail(con,booking_id)

@app.get("/api/bookings")
def list_bookings(status: Optional[str]=None, venue: Optional[str]=None):
    with connect() as con:
        sql="SELECT id FROM bookings WHERE 1=1"; params=[]
        if status: sql += " AND status=?"; params.append(status)
        if venue: sql += " AND venue=?"; params.append(venue)
        sql += " ORDER BY created_at DESC"
        return [booking_detail(con,r["id"]) for r in con.execute(sql,params)]

@app.get("/api/bookings/{booking_id}")
def get_booking(booking_id:int):
    with connect() as con:
        result=booking_detail(con,booking_id)
        if not result: raise HTTPException(404,"Booking not found.")
        return result

@app.patch("/api/bookings/{booking_id}/approvals/{stage}")
def update_approval(booking_id:int, stage:str, data:ApprovalUpdate):
    if stage not in APPROVAL_STAGES: raise HTTPException(404,"Unknown approval stage.")
    with connect() as con:
        booking=con.execute("SELECT * FROM bookings WHERE id=?",(booking_id,)).fetchone()
        if not booking: raise HTTPException(404,"Booking not found.")
        approval=con.execute("SELECT * FROM approvals WHERE booking_id=? AND stage=?",(booking_id,stage)).fetchone()
        if not approval: raise HTTPException(404,"Approval record not found.")
        index=APPROVAL_STAGES.index(stage)
        if index>0:
            previous=con.execute("SELECT status FROM approvals WHERE booking_id=? AND stage=?",(booking_id,APPROVAL_STAGES[index-1])).fetchone()
            if previous["status"]!="Approved": raise HTTPException(409,"The previous approval stage must be approved first.")
        if approval["status"]!="Pending": raise HTTPException(409,"This approval stage has already been processed.")
        con.execute("UPDATE approvals SET status=?,reviewer=?,remarks=?,updated_at=CURRENT_TIMESTAMP WHERE booking_id=? AND stage=?",(data.decision,data.reviewer,data.remarks,booking_id,stage))
        if data.decision=="Rejected":
            con.execute("UPDATE bookings SET status='Rejected' WHERE id=?",(booking_id,))
        elif stage=="Event Coordinator":
            con.execute("UPDATE bookings SET status='Approved' WHERE id=?",(booking_id,))
            if booking["needs_mic"]: con.execute("INSERT OR IGNORE INTO arrangements(booking_id,resource_type,quantity) VALUES(?,?,?)",(booking_id,"Microphone",booking["mic_quantity"]))
            if booking["needs_chairs"]: con.execute("INSERT OR IGNORE INTO arrangements(booking_id,resource_type,quantity) VALUES(?,?,?)",(booking_id,"Chairs",booking["chair_quantity"]))
        else:
            next_stage=APPROVAL_STAGES[index+1]
            con.execute("UPDATE bookings SET status=? WHERE id=?",(f"Pending {next_stage} Approval",booking_id))
        con.execute("INSERT INTO notifications(booking_id,message) VALUES(?,?)",(booking_id,f"{stage}: {data.decision}"))
        con.commit()
        return booking_detail(con,booking_id)

@app.patch("/api/bookings/{booking_id}/arrangements/{resource_type}")
def update_arrangement(booking_id:int, resource_type:str, data:ArrangementUpdate):
    if resource_type not in ["Microphone","Chairs"]: raise HTTPException(404,"Unknown resource type.")
    with connect() as con:
        booking=con.execute("SELECT status FROM bookings WHERE id=?",(booking_id,)).fetchone()
        if not booking: raise HTTPException(404,"Booking not found.")
        if booking["status"]!="Approved": raise HTTPException(409,"Arrangements can be updated only after final booking approval.")
        item=con.execute("SELECT * FROM arrangements WHERE booking_id=? AND resource_type=?",(booking_id,resource_type)).fetchone()
        if not item: raise HTTPException(404,"No such arrangement was requested.")
        acknowledgement=data.acknowledgement or item["acknowledgement"]
        completion=data.completion or item["completion"]
        if completion!="Not Started" and acknowledgement!="Acknowledged": raise HTTPException(409,"Acknowledge the task before updating its completion.")
        con.execute("UPDATE arrangements SET acknowledgement=?,completion=?,coordinator=?,notes=? WHERE booking_id=? AND resource_type=?",(acknowledgement,completion,data.coordinator,data.notes,booking_id,resource_type))
        con.execute("INSERT INTO notifications(booking_id,message) VALUES(?,?)",(booking_id,f"{resource_type} arrangement updated: {acknowledgement} / {completion}"))
        con.commit()
        return booking_detail(con,booking_id)

@app.get("/api/dashboard/stats")
def dashboard_stats(month: str=Query(..., pattern=r"^\d{4}-\d{2}$")):
    with connect() as con:
        total=con.execute("SELECT COUNT(*) AS n FROM bookings b WHERE b.status='Approved' AND EXISTS (SELECT 1 FROM booking_periods p WHERE p.booking_id=b.id AND substr(p.event_date,1,7)=?)",(month,)).fetchone()["n"]
        by_venue=[]
        for v in VENUES:
            n=con.execute("SELECT COUNT(DISTINCT b.id) AS n FROM bookings b JOIN booking_periods p ON p.booking_id=b.id WHERE b.venue=? AND b.status='Approved' AND substr(p.event_date,1,7)=?",(v["name"],month)).fetchone()["n"]
            by_venue.append({"venue":v["name"],"bookings":n})
        pending=con.execute("SELECT COUNT(*) AS n FROM bookings WHERE status LIKE 'Pending%' ").fetchone()["n"]
        return {"month":month,"approved_bookings":total,"pending_applications":pending,"by_venue":by_venue}

@app.get("/api/calendar")
def calendar(start: date, end: date, venue: Optional[str]=None):
    if end < start: raise HTTPException(400,"End date must be on or after start date.")
    with connect() as con:
        sql="""SELECT b.id,b.event_name,b.venue,b.teacher_name,b.status,p.event_date,p.period_number,p.start_time,p.end_time
        FROM bookings b JOIN booking_periods p ON p.booking_id=b.id WHERE b.status='Approved' AND p.event_date BETWEEN ? AND ?"""
        params=[start.isoformat(),end.isoformat()]
        if venue: sql += " AND b.venue=?"; params.append(venue)
        sql += " ORDER BY p.event_date,p.period_number"
        return [dict(r) for r in con.execute(sql,params)]

@app.get("/api/notifications")
def notifications():
    with connect() as con: return [dict(r) for r in con.execute("SELECT * FROM notifications ORDER BY created_at DESC LIMIT 100")]

@app.patch("/api/notifications/{notification_id}/read")
def mark_notification_read(notification_id:int):
    with connect() as con:
        cur=con.execute("UPDATE notifications SET is_read=1 WHERE id=?",(notification_id,))
        if cur.rowcount==0: raise HTTPException(404,"Notification not found.")
        con.commit()
        return {"message":"Notification marked as read."}
