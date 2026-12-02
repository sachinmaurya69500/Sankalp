import base64, csv, io, math, os, re, time, urllib.parse
from datetime import datetime
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, PlainTextResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

DATABASE_URL = os.getenv("DATABASE_URL", "postgres://sankalp_user:sankalp_secure_password@localhost:5435/sankalp_db")
PORT = int(os.getenv("PORT", "8088"))
UPLOADS_DIR = Path(os.getenv("UPLOADS_DIR", "/app/uploads"))
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
app = FastAPI(title="Sankalp 100K Tracker API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
pool = ConnectionPool(DATABASE_URL, min_size=1, max_size=10, open=False)

@app.on_event("startup")
def startup():
    pool.open(wait=True)

@app.on_event("shutdown")
def shutdown():
    pool.close()

def db(sql: str, params=(), fetch=True):
    with pool.connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(sql, params)
            rows = cur.fetchall() if fetch and cur.description else []
        conn.commit()
        return rows

def plant(r):
    if not r: return None
    return {"id":r["id"],"speciesKey":r["species_key"],"customSpecies":r.get("custom_species") or "","regionEn":r["region_en"],"regionHi":r["region_hi"],"zone":r["zone"],"lat":float(r["lat"]),"lng":float(r["lng"]),"planter":r["planter"],"guardKey":r["guard_key"],"captureMode":r["capture_mode"],"dateStr":r["date_str"],"status":r["status"],"synced":r["synced"],"note":r.get("note") or "","photo":r["photo"],"auditState":r.get("audit_state") or "Verified","createdAt":r.get("created_at"),"updatedAt":r.get("updated_at")}

def save_photo(value, name="plant"):
    if not value: return "/uploads/sample_sapling.svg"
    if isinstance(value, str) and (value.startswith("/uploads/") or value.startswith("http://") or value.startswith("https://")): return value
    safe = re.sub(r"[^a-zA-Z0-9_-]", "_", str(name or "plant")); stamp = int(time.time()*1000)
    try:
        if isinstance(value, str) and value.startswith("data:image/svg+xml"):
            raw = value.split(",",1)[1] if "," in value else value
            content = base64.b64decode(raw).decode() if ";base64," in value else urllib.parse.unquote(raw)
            fn=f"{safe}_{stamp}.svg"; (UPLOADS_DIR/fn).write_text(content); return f"/uploads/{fn}"
        if isinstance(value, str) and value.startswith("data:image/") and ";base64," in value:
            kind, raw=value[11:].split(";base64,",1); ext="jpg" if kind.lower()=="jpeg" else kind.lower()
            fn=f"{safe}_{stamp}.{ext}"; (UPLOADS_DIR/fn).write_bytes(base64.b64decode(raw)); return f"/uploads/{fn}"
        if isinstance(value, str) and value.lstrip().startswith("<svg"):
            fn=f"{safe}_{stamp}.svg"; (UPLOADS_DIR/fn).write_text(value); return f"/uploads/{fn}"
    except Exception: pass
    return value

def stats():
    c=db("SELECT COALESCE(MAX(CASE WHEN key='base_planted_offset' THEN val_int END),42844) base_offset, COALESCE(MAX(CASE WHEN key='target_goal' THEN val_int END),100000) target_goal, COALESCE(MAX(CASE WHEN key='broadcast_msg' THEN val_str END),'') broadcast_msg FROM campaign_config")[0]
    p=db("SELECT COUNT(*) total_records, COUNT(*) FILTER (WHERE status='Healthy') healthy_count, COUNT(*) FILTER (WHERE status='Needs Care') care_count, COUNT(*) FILTER (WHERE audit_state='Verified' OR audit_state IS NULL) verified_count, COUNT(*) FILTER (WHERE audit_state='Flagged') flagged_count, COUNT(*) FILTER (WHERE capture_mode='Manual') manual_count, COUNT(DISTINCT planter) unique_planters FROM plants")[0]
    total=int(p['total_records'] or 0); planted=int(c['base_offset'] or 42844)+total; goal=int(c['target_goal'] or 100000)
    return {"totalPlanted":planted,"targetGoal":goal,"progressPct":round(min(100,planted/goal*100),2),"survivalRate":round(int(p['healthy_count'] or 0)/total*100,1) if total else 94.2,"volunteersCount":3120+int(p['unique_planters'] or 0),"totalRecords":total,"healthyCount":int(p['healthy_count'] or 0),"careCount":int(p['care_count'] or 0),"verifiedCount":int(p['verified_count'] or 0),"flaggedCount":int(p['flagged_count'] or 0),"manualCount":int(p['manual_count'] or 0),"broadcastMsg":c['broadcast_msg'] or ""}

@app.get('/api/health')
def health():
    try: return {"status":"ok","service":"sankalp-100k-tracker-api","database":"connected","dbTime":db("SELECT NOW() now")[0]['now'],"uptime":time.monotonic()}
    except Exception as e: raise HTTPException(500, detail={"status":"error","database":"disconnected","message":str(e)})

@app.get('/api/stats')
def get_stats(): return stats()

@app.get('/api/plants')
def list_plants(search: str|None=None, status: str|None=None):
    sql="SELECT * FROM plants"; args=[]; cond=[]
    if search and search.strip(): args.append('%'+search.strip().lower()+'%'); p='%s'; cond.append("(LOWER(id) LIKE %s OR LOWER(species_key) LIKE %s OR LOWER(custom_species) LIKE %s OR LOWER(region_en) LIKE %s OR LOWER(region_hi) LIKE %s OR LOWER(zone) LIKE %s OR LOWER(planter) LIKE %s)" % tuple(["%s"]*7)); args=args*7
    if status and status!='ALL': cond.append("synced=FALSE" if status=='Queued' else "status=%s"); args += [] if status=='Queued' else [status]
    if cond: sql += " WHERE "+" AND ".join(cond)
    return [plant(x) for x in db(sql+" ORDER BY created_at DESC", args)]

@app.get('/api/plants/{pid}')
def get_plant(pid):
    rows=db("SELECT * FROM plants WHERE id=%s",[pid]);
    if not rows: raise HTTPException(404,"Plant not found")
    return {"plant":plant(rows[0]),"healthLogs":db("SELECT * FROM health_logs WHERE plant_id=%s ORDER BY logged_at DESC",[pid])}

def values(p, pid, synced=True):
    return [pid,p.get('speciesKey'),p.get('customSpecies',''),p.get('regionEn') or 'Haridwar, Uttarakhand',p.get('regionHi') or 'हरिद्वार, उत्तराखंड',p.get('zone') or 'Field Zone',float(p.get('lat')),float(p.get('lng')),p.get('planter') or 'Volunteer',p.get('guardKey') or 'Tree Guard',p.get('captureMode') or 'Manual',p.get('dateStr') or datetime.now().strftime('%d %b %Y'),p.get('status') or 'Healthy',synced,p.get('note') or '',save_photo(p.get('photo'),pid)]

@app.post('/api/plants')
def create_plant(p: dict):
    if not p.get('planter') or not p.get('speciesKey') or p.get('lat') is None or p.get('lng') is None: raise HTTPException(400,'Missing required plantation fields (planter, speciesKey, lat, lng)')
    pid=p.get('id') or f"SNK-2026-{'STK' if 'Shantikunj' in (p.get('regionEn') or '') else 'HRD'}-{stats()['totalPlanted']+1:06d}"
    row=db("INSERT INTO plants (id,species_key,custom_species,region_en,region_hi,zone,lat,lng,planter,guard_key,capture_mode,date_str,status,synced,note,photo) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) RETURNING *",values(p,pid,p.get('synced',True)))[0]
    db("INSERT INTO health_logs (plant_id,previous_status,new_status,note) VALUES (%s,'Planted',%s,%s)",[pid,p.get('status','Healthy'),p.get('note') or 'Initial plantation record'],False)
    return {"success":True,"message":"Plantation registered successfully in PostgreSQL","plant":plant(row),"stats":stats()}

@app.patch('/api/plants/{pid}/health')
def health_update(pid, p: dict):
    if p.get('status') not in ('Healthy','Needs Care'): raise HTTPException(400,'Valid status ("Healthy" or "Needs Care") is required')
    old=db("SELECT status FROM plants WHERE id=%s",[pid]);
    if not old: raise HTTPException(404,'Plant not found')
    row=db("UPDATE plants SET status=%s,note=COALESCE(NULLIF(%s,''),note),updated_at=CURRENT_TIMESTAMP WHERE id=%s RETURNING *",[p['status'],p.get('note',''),pid])[0]
    db("INSERT INTO health_logs (plant_id,previous_status,new_status,note) VALUES (%s,%s,%s,%s)",[pid,old[0]['status'],p['status'],p.get('note') or 'Field health check observation'],False)
    return {"success":True,"message":"Sapling health status updated in PostgreSQL","plant":plant(row),"stats":stats()}

@app.post('/api/plants/batch-sync')
def batch_sync(body: dict):
    ps=body.get('plants');
    if not isinstance(ps,list) or not ps: raise HTTPException(400,'No plants provided for synchronization')
    out=[]
    for p in ps:
        pid=p.get('id'); row=db("INSERT INTO plants (id,species_key,custom_species,region_en,region_hi,zone,lat,lng,planter,guard_key,capture_mode,date_str,status,synced,note,photo) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,TRUE,%s,%s) ON CONFLICT(id) DO UPDATE SET synced=TRUE,status=EXCLUDED.status,note=EXCLUDED.note,photo=EXCLUDED.photo,updated_at=CURRENT_TIMESTAMP RETURNING *",values(p,pid))[0]; out.append(plant(row))
    return {"success":True,"message":f"Successfully synced {len(out)} record(s) to PostgreSQL","syncedCount":len(out),"plants":out,"stats":stats()}

@app.post('/api/upload')
def upload(body: dict):
    if not body.get('image'): raise HTTPException(400,'Image data is required')
    loc=save_photo(body['image'],body.get('name','sapling')); return {"success":True,"url":loc,"location":loc}

@app.get('/uploads/{filename}')
def upload_file(filename):
    path=(UPLOADS_DIR/filename).resolve()
    if UPLOADS_DIR.resolve() not in path.parents: raise HTTPException(400,'Invalid path')
    if not path.exists(): raise HTTPException(404,'File not found')
    return FileResponse(path)

@app.get('/api/admin/config')
def config(): return {r['key']:(r['val_str'] if r['val_str'] not in (None,'') else r['val_int']) for r in db('SELECT key,val_int,val_str FROM campaign_config')}

@app.post('/api/admin/config')
def save_config(body: dict):
    for k,v in body.items(): db("INSERT INTO campaign_config(key,val_int,val_str) VALUES(%s,%s,%s) ON CONFLICT(key) DO UPDATE SET val_int=%s,val_str=%s",[k,v if isinstance(v,(int,float)) else None,str(v or ''),v if isinstance(v,(int,float)) else None,str(v or '')],False)
    return {"success":True,"message":"Configuration saved in PostgreSQL","stats":stats()}

@app.post('/api/admin/verify-pin')
def verify_pin(body: dict):
    correct=db("SELECT val_str FROM campaign_config WHERE key='admin_pin'")[0].get('val_str') or '1008'
    if str(body.get('pin','')).strip()==correct: return {"success":True,"authorized":True,"token":"sankalp_auth_"+str(int(time.time()*1000))}
    raise HTTPException(401,'Invalid security PIN')

@app.patch('/api/plants/{pid}/audit')
def audit(pid, body: dict):
    if body.get('auditState') not in ('Verified','Flagged'): raise HTTPException(400,'Valid auditState ("Verified" or "Flagged") is required')
    rows=db("UPDATE plants SET audit_state=%s,updated_at=CURRENT_TIMESTAMP WHERE id=%s RETURNING *",[body['auditState'],pid]);
    if not rows: raise HTTPException(404,'Plant not found')
    return {"success":True,"plant":plant(rows[0]),"stats":stats()}

@app.post('/api/plants/bulk-audit')
def bulk_audit(body: dict):
    state=body.get('auditState','Verified'); ids=body.get('ids');
    if body.get('allFlagged'): rows=db("UPDATE plants SET audit_state=%s,updated_at=CURRENT_TIMESTAMP WHERE audit_state='Flagged' RETURNING id",[state])
    elif isinstance(ids,list) and ids: rows=db("UPDATE plants SET audit_state=%s,updated_at=CURRENT_TIMESTAMP WHERE id=ANY(%s) RETURNING id",[state,ids])
    else: raise HTTPException(400,'Provide ids array or allFlagged: true')
    return {"success":True,"updatedCount":len(rows),"stats":stats()}

@app.delete('/api/plants/{pid}')
def delete(pid):
    rows=db("DELETE FROM plants WHERE id=%s RETURNING id",[pid]);
    if not rows: raise HTTPException(404,'Plant not found')
    return {"success":True,"message":f"Plant {pid} removed from PostgreSQL registry","stats":stats()}

@app.post('/api/admin/geofence-scan')
def scan(body: dict):
    clat=float(body.get('centerLat',29.9835)); clng=float(body.get('centerLng',78.1872)); radius=float(body.get('radiusKm',65)); manual=body.get('flagManual',True); rows=db('SELECT id,lat,lng,capture_mode FROM plants'); ids=[]
    for r in rows:
        dlat=(float(r['lat'])-clat)*111; dlng=(float(r['lng'])-clng)*111*math.cos(math.radians(clat))
        if math.hypot(dlat,dlng)>radius or (manual and r['capture_mode']=='Manual'): ids.append(r['id'])
    if ids: db("UPDATE plants SET audit_state='Flagged',updated_at=CURRENT_TIMESTAMP WHERE id=ANY(%s)",[ids],False)
    return {"success":True,"totalScanned":len(rows),"flaggedCount":len(ids),"flaggedIds":ids,"stats":stats()}

@app.get('/api/admin/export-csv')
def export_csv():
    rows=db('SELECT * FROM plants ORDER BY created_at DESC'); out=io.StringIO(); w=csv.writer(out); w.writerow(['Unique_ID','Species','Custom_Species','Planter_Name','Region_EN','Region_HI','Zone','Latitude','Longitude','Tree_Guard','Capture_Mode','Health_Status','Audit_Status','Photo_URL','Date_Planted','Created_At'])
    for r in rows: w.writerow([r['id'],r['species_key'],r['custom_species'],r['planter'],r['region_en'],r['region_hi'],r['zone'],r['lat'],r['lng'],r['guard_key'],r['capture_mode'],r['status'],r['audit_state'],r['photo'],r['date_str'],r['created_at']])
    return PlainTextResponse(out.getvalue(),media_type='text/csv',headers={'Content-Disposition':f'attachment; filename="Sankalp_100K_Registry_{datetime.now():%Y-%m-%d}.csv"'})

# Keep the existing volunteer/admin web clients available to the APK WebViews.
PUBLIC_DIR = Path('/app/public')
if PUBLIC_DIR.exists():
    @app.get('/admin')
    def admin_page():
        return FileResponse(PUBLIC_DIR / 'admin.html')
    @app.get('/')
    def volunteer_page():
        return FileResponse(PUBLIC_DIR / 'index.html')
    app.mount('/', StaticFiles(directory=PUBLIC_DIR, html=True), name='web')
