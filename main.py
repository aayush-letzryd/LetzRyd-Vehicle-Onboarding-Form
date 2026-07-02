import os
import psycopg2
from psycopg2 import pool
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, Any
import logging

# ─────────────────────────────────────────────────────────
# Configure Logging
# ─────────────────────────────────────────────────────────
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="LetzRyd Fleet Operations API - Vehicle Onboarding & PDI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─────────────────────────────────────────────────────────
# PostgreSQL Connection Pool
# ─────────────────────────────────────────────────────────
try:
    postgreSQL_pool = psycopg2.pool.SimpleConnectionPool(
        1, 20,
        user=os.environ.get("DB_USER", "postgres"),
        password=os.environ.get("DB_PASS", r"8S5]U3@L^Xz)\FH}"),
        host=os.environ.get("DB_HOST", "35.200.196.113"),
        port=os.environ.get("DB_PORT", "5432"),
        database=os.environ.get("DB_NAME", "postgres")
    )
    if postgreSQL_pool:
        print("[OK] Production connection pool created successfully.")
except (Exception, psycopg2.DatabaseError) as error:
    print("[ERROR] Error connecting to PostgreSQL:", error)

# ─────────────────────────────────────────────────────────
# Startup Event — Heavy PDI Table Generation
# ─────────────────────────────────────────────────────────
@app.on_event("startup")
def startup_event():
    conn = postgreSQL_pool.getconn()
    try:
        cur = conn.cursor()
        
        # ── Cities Dictionary Table ──
        cur.execute("CREATE TABLE IF NOT EXISTS cities (id SERIAL PRIMARY KEY, name VARCHAR(255) NOT NULL UNIQUE);")
        cur.execute("SELECT COUNT(*) FROM cities;")
        if cur.fetchone()[0] == 0:
            cur.execute("INSERT INTO cities (name) VALUES ('Hyderabad'), ('Bangalore'), ('Mumbai'), ('Chennai'), ('Delhi') ON CONFLICT (name) DO NOTHING;")
            print("[OK] Cities seeded.")

        # ── Massive Vehicle Onboarding & PDI Table ──
        cur.execute("""
            CREATE TABLE IF NOT EXISTS vehicle_onboarding (
                id SERIAL PRIMARY KEY,
                
                -- Identity & Status
                vehicle_number VARCHAR(100),
                letzryd_unique_no VARCHAR(100),
                city_name VARCHAR(100),
                model VARCHAR(255),
                received_allocated VARCHAR(50),
                delivery_month VARCHAR(50),
                
                -- Compliance & Validities
                registration_date VARCHAR(50),
                rto_tax_validity VARCHAR(50),
                permit_validity VARCHAR(50),
                fitness_validity VARCHAR(50),
                pollution_validity VARCHAR(50),
                insurance_validity VARCHAR(50),
                authorization_certificate VARCHAR(255),
                insurance_mapping VARCHAR(255),
                
                -- Asset & Accessory Checklist
                kms_reading VARCHAR(50),
                tracking_device_vendor VARCHAR(100),
                tracking_device_type VARCHAR(100),
                cng_installed VARCHAR(50),
                cng_plate VARCHAR(100),
                cng_installation_date VARCHAR(50),
                jack VARCHAR(50),
                jack_rod VARCHAR(50),
                spanner VARCHAR(50),
                parking_triangle VARCHAR(50),
                fire_extinguishers VARCHAR(50),
                seat_cover VARCHAR(50),
                floor_carpet VARCHAR(50),
                
                -- PDI Photographic Verification (Base64 TEXT fields)
                image_front TEXT,
                image_lh TEXT,
                image_back TEXT,
                image_rh TEXT,
                engine_chasis_no_img TEXT,
                battery_sl_no_img TEXT,
                engine_compartment_img TEXT,
                fast_tag_img TEXT,
                music_system_img TEXT,
                key_quantity_img TEXT,
                rh_fr_tyre_img TEXT,
                lh_fr_tyre_img TEXT,
                rh_rear_tyre_img TEXT,
                lh_rear_tyre_img TEXT,
                spare_wheel_img TEXT,

                is_migrated BOOLEAN NULL,
                created_at TIMESTAMP DEFAULT NOW()
            );
        """)
        conn.commit()
        cur.close()
        print("[OK] Database setup complete - 42-column vehicle_onboarding table ready.")
    except Exception as e:
        print(f"[ERROR] Startup table creation error: {e}")
        conn.rollback()
    finally:
        postgreSQL_pool.putconn(conn)

# ─────────────────────────────────────────────────────────
# Pydantic Data Model (Strictly mapping 42 fields)
# ─────────────────────────────────────────────────────────
class VehicleData(BaseModel):
    # Panel 1
    vehicle_number: str
    letzryd_unique_no: Optional[str] = None
    city_name: str
    model: str
    received_allocated: str
    delivery_month: Optional[str] = None
    
    # Panel 2
    registration_date: str
    rto_tax_validity: Optional[str] = None
    permit_validity: Optional[str] = None
    fitness_validity: str
    pollution_validity: Optional[str] = None
    insurance_validity: str
    authorization_certificate: Optional[str] = None
    insurance_mapping: Optional[str] = None
    
    # Panel 3
    kms_reading: str
    tracking_device_vendor: Optional[str] = None
    tracking_device_type: Optional[str] = None
    cng_installed: Optional[str] = None
    cng_plate: Optional[str] = None
    cng_installation_date: Optional[str] = None
    jack: Optional[str] = None
    jack_rod: Optional[str] = None
    spanner: Optional[str] = None
    parking_triangle: Optional[str] = None
    fire_extinguishers: Optional[str] = None
    seat_cover: Optional[str] = None
    floor_carpet: Optional[str] = None

    # Panel 4
    image_front: Optional[Any] = None
    image_lh: Optional[Any] = None
    image_back: Optional[Any] = None
    image_rh: Optional[Any] = None
    engine_chasis_no_img: Optional[Any] = None
    battery_sl_no_img: Optional[Any] = None
    engine_compartment_img: Optional[Any] = None
    fast_tag_img: Optional[Any] = None
    music_system_img: Optional[Any] = None
    key_quantity_img: Optional[Any] = None
    rh_fr_tyre_img: Optional[Any] = None
    lh_fr_tyre_img: Optional[Any] = None
    rh_rear_tyre_img: Optional[Any] = None
    lh_rear_tyre_img: Optional[Any] = None
    spare_wheel_img: Optional[Any] = None

def extract_image(val: Any) -> Optional[str]:
    if val is None: return None
    if isinstance(val, list) and len(val) > 0:
        first = val[0]
        return first.get("content") if isinstance(first, dict) else str(first)
    return val if isinstance(val, str) and val.startswith("data:") else None

# ─────────────────────────────────────────────────────────
# Cities List API
# ─────────────────────────────────────────────────────────
@app.get("/api/cities")
def get_all_cities():
    conn = postgreSQL_pool.getconn()
    try:
        cur = conn.cursor()
        cur.execute("SELECT id, name FROM cities ORDER BY id;")
        return [{"value": r[1], "text": r[1]} for r in cur.fetchall()]
    except Exception as e:
        logger.error(f"Error fetching cities: {e}")
        return [] 
    finally:
        postgreSQL_pool.putconn(conn)

# ─────────────────────────────────────────────────────────
# Vehicle Operations API: Dual-Lookup Retrieval (Reg No or ID)
# ─────────────────────────────────────────────────────────
@app.get("/api/vehicle/{identifier}")
def get_vehicle(identifier: str):
    conn = postgreSQL_pool.getconn()
    try:
        cur = conn.cursor()
        # If user typed an ID number, search by ID. Otherwise, search by Vehicle Registration Number.
        if identifier.isdigit():
            cur.execute("SELECT * FROM vehicle_onboarding WHERE id = %s;", (int(identifier),))
        else:
            cur.execute("SELECT * FROM vehicle_onboarding WHERE vehicle_number ILIKE %s ORDER BY id DESC LIMIT 1;", (identifier,))
            
        r = cur.fetchone()
        if not r: 
            raise HTTPException(status_code=404, detail="Vehicle record not found.")
            
        cols = [d[0] for d in cur.description]
        return dict(zip(cols, r))
    finally:
        postgreSQL_pool.putconn(conn)

@app.get("/api/vehicle")
def get_all_vehicles():
    conn = postgreSQL_pool.getconn()
    try:
        cur = conn.cursor()
        cur.execute("SELECT * FROM vehicle_onboarding ORDER BY id DESC;")
        cols = [d[0] for d in cur.description]
        return [dict(zip(cols, row)) for row in cur.fetchall()]
    finally:
        postgreSQL_pool.putconn(conn)

# ─────────────────────────────────────────────────────────
# Vehicle Operations API: Mass Data Insertion (POST)
# ─────────────────────────────────────────────────────────
@app.post("/api/vehicle")
def create_vehicle(data: VehicleData):
    conn = postgreSQL_pool.getconn()
    try:
        cur = conn.cursor()
        cur.execute("""
            INSERT INTO vehicle_onboarding (
                vehicle_number, letzryd_unique_no, city_name, model, received_allocated, delivery_month,
                registration_date, rto_tax_validity, permit_validity, fitness_validity, pollution_validity, insurance_validity, authorization_certificate, insurance_mapping,
                kms_reading, tracking_device_vendor, tracking_device_type, cng_installed, cng_plate, cng_installation_date, jack, jack_rod, spanner, parking_triangle, fire_extinguishers, seat_cover, floor_carpet,
                image_front, image_lh, image_back, image_rh, engine_chasis_no_img, battery_sl_no_img, engine_compartment_img, fast_tag_img, music_system_img, key_quantity_img, rh_fr_tyre_img, lh_fr_tyre_img, rh_rear_tyre_img, lh_rear_tyre_img, spare_wheel_img
            ) VALUES (
                %s,%s,%s,%s,%s,%s,
                %s,%s,%s,%s,%s,%s,%s,%s,
                %s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,
                %s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s
            ) RETURNING id;
        """, (
            data.vehicle_number, data.letzryd_unique_no, data.city_name, data.model, data.received_allocated, data.delivery_month,
            data.registration_date, data.rto_tax_validity, data.permit_validity, data.fitness_validity, data.pollution_validity, data.insurance_validity, data.authorization_certificate, data.insurance_mapping,
            data.kms_reading, data.tracking_device_vendor, data.tracking_device_type, data.cng_installed, data.cng_plate, data.cng_installation_date, data.jack, data.jack_rod, data.spanner, data.parking_triangle, data.fire_extinguishers, data.seat_cover, data.floor_carpet,
            extract_image(data.image_front), extract_image(data.image_lh), extract_image(data.image_back), extract_image(data.image_rh),
            extract_image(data.engine_chasis_no_img), extract_image(data.battery_sl_no_img), extract_image(data.engine_compartment_img), extract_image(data.fast_tag_img),
            extract_image(data.music_system_img), extract_image(data.key_quantity_img), extract_image(data.rh_fr_tyre_img), extract_image(data.lh_fr_tyre_img),
            extract_image(data.rh_rear_tyre_img), extract_image(data.lh_rear_tyre_img), extract_image(data.spare_wheel_img)
        ))
        new_id = cur.fetchone()[0]
        conn.commit()
        return {"success": True, "id": new_id}
    except Exception as e:
        logger.error(f"DB Insert Error: {e}")
        conn.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        postgreSQL_pool.putconn(conn)

# ─────────────────────────────────────────────────────────
# Vehicle Operations API: Mass Data Update (PUT)
# ─────────────────────────────────────────────────────────
@app.put("/api/vehicle/{id}")
def update_vehicle(id: int, data: VehicleData):
    conn = postgreSQL_pool.getconn()
    try:
        cur = conn.cursor()
        cur.execute("""
            UPDATE vehicle_onboarding SET 
                vehicle_number=%s, letzryd_unique_no=%s, city_name=%s, model=%s, received_allocated=%s, delivery_month=%s,
                registration_date=%s, rto_tax_validity=%s, permit_validity=%s, fitness_validity=%s, pollution_validity=%s, insurance_validity=%s, authorization_certificate=%s, insurance_mapping=%s,
                kms_reading=%s, tracking_device_vendor=%s, tracking_device_type=%s, cng_installed=%s, cng_plate=%s, cng_installation_date=%s, jack=%s, jack_rod=%s, spanner=%s, parking_triangle=%s, fire_extinguishers=%s, seat_cover=%s, floor_carpet=%s,
                image_front=%s, image_lh=%s, image_back=%s, image_rh=%s, engine_chasis_no_img=%s, battery_sl_no_img=%s, engine_compartment_img=%s, fast_tag_img=%s, music_system_img=%s, key_quantity_img=%s, rh_fr_tyre_img=%s, lh_fr_tyre_img=%s, rh_rear_tyre_img=%s, lh_rear_tyre_img=%s, spare_wheel_img=%s
            WHERE id = %s;
        """, (
            data.vehicle_number, data.letzryd_unique_no, data.city_name, data.model, data.received_allocated, data.delivery_month,
            data.registration_date, data.rto_tax_validity, data.permit_validity, data.fitness_validity, data.pollution_validity, data.insurance_validity, data.authorization_certificate, data.insurance_mapping,
            data.kms_reading, data.tracking_device_vendor, data.tracking_device_type, data.cng_installed, data.cng_plate, data.cng_installation_date, data.jack, data.jack_rod, data.spanner, data.parking_triangle, data.fire_extinguishers, data.seat_cover, data.floor_carpet,
            extract_image(data.image_front), extract_image(data.image_lh), extract_image(data.image_back), extract_image(data.image_rh),
            extract_image(data.engine_chasis_no_img), extract_image(data.battery_sl_no_img), extract_image(data.engine_compartment_img), extract_image(data.fast_tag_img),
            extract_image(data.music_system_img), extract_image(data.key_quantity_img), extract_image(data.rh_fr_tyre_img), extract_image(data.lh_fr_tyre_img),
            extract_image(data.rh_rear_tyre_img), extract_image(data.lh_rear_tyre_img), extract_image(data.spare_wheel_img),
            id
        ))
        conn.commit()
        return {"success": True}
    except Exception as e:
        logger.error(f"DB Update Error: {e}")
        conn.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        postgreSQL_pool.putconn(conn)

# ─────────────────────────────────────────────────────────
# Static files
# ─────────────────────────────────────────────────────────
app.mount("/", StaticFiles(directory=".", html=True), name="static")