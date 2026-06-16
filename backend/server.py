from fastapi import FastAPI, APIRouter, HTTPException, Header, UploadFile, File, Form, Depends
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
import base64
from datetime import datetime, timedelta, timezone
from jose import jwt, JWTError
from supabase import create_client, Client


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB (kept for parity with platform)
mongo_url = os.environ['MONGO_URL']
mongo_client = AsyncIOMotorClient(mongo_url)
db = mongo_client[os.environ['DB_NAME']]

# Supabase
SUPABASE_URL = os.environ['SUPABASE_URL']
SUPABASE_SERVICE_ROLE_KEY = os.environ['SUPABASE_SERVICE_ROLE_KEY']
supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

# Auth
ADMIN_PASSCODE = os.environ['MEMORIES_ADMIN_PASSCODE']
JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGORITHM = os.environ['JWT_ALGORITHM']
JWT_EXPIRY_DAYS = int(os.environ['JWT_EXPIRY_DAYS'])
STORAGE_BUCKET = 'event-photos'

app = FastAPI(title="Little Chapters API")
api_router = APIRouter(prefix="/api")


# =====================
# Models
# =====================
class PasscodeRequest(BaseModel):
    passcode: str


class TokenResponse(BaseModel):
    token: str
    is_admin: bool


class PhotoCreate(BaseModel):
    album_id: str
    image_url: str
    caption: Optional[str] = None


# =====================
# Auth helpers
# =====================
def create_jwt(is_admin: bool) -> str:
    payload = {
        'is_admin': is_admin,
        'iat': datetime.now(timezone.utc),
        'exp': datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRY_DAYS),
        'sub': 'memories-user',
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_jwt(token: str) -> Dict[str, Any]:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except JWTError as e:
        raise HTTPException(status_code=401, detail=f"Invalid token: {e}")


def require_auth(authorization: Optional[str] = Header(None)) -> Dict[str, Any]:
    if not authorization or not authorization.lower().startswith('bearer '):
        raise HTTPException(status_code=401, detail="Missing bearer token")
    token = authorization.split(' ', 1)[1]
    return decode_jwt(token)


def require_admin(authorization: Optional[str] = Header(None)) -> Dict[str, Any]:
    payload = require_auth(authorization)
    if not payload.get('is_admin'):
        raise HTTPException(status_code=403, detail="Admin access required")
    return payload


# =====================
# Helpers - data normalization
# =====================
def public_storage_url(bucket: str, path: str) -> str:
    return f"{SUPABASE_URL}/storage/v1/object/public/{bucket}/{path}"


def add_album_cover_fallback(album: Dict[str, Any], approved_photos_by_album: Dict[str, List[str]]) -> Dict[str, Any]:
    if album.get('cover_photo_url'):
        return album
    photos = approved_photos_by_album.get(album['id'], [])
    if photos:
        return {**album, 'cover_photo_url': photos[0]}
    return album


def fetch_approved_photos_by_album() -> Dict[str, List[str]]:
    try:
        res = supabase.table('photos').select('album_id,image_url,status').eq('status', 'approved').execute()
        grouped: Dict[str, List[str]] = {}
        for p in (res.data or []):
            grouped.setdefault(p['album_id'], []).append(p['image_url'])
        return grouped
    except Exception as e:
        logging.exception(f"fetch_approved_photos_by_album failed: {e}")
        return {}


# =====================
# Routes
# =====================
@api_router.get("/")
async def root():
    return {"message": "Little Chapters API"}


@api_router.post("/auth/passcode", response_model=TokenResponse)
async def auth_passcode(req: PasscodeRequest):
    if not ADMIN_PASSCODE:
        raise HTTPException(status_code=500, detail="Server not configured")
    if req.passcode != ADMIN_PASSCODE:
        raise HTTPException(status_code=401, detail="Incorrect passcode")
    token = create_jwt(is_admin=True)
    return TokenResponse(token=token, is_admin=True)


@api_router.get("/auth/me")
async def auth_me(payload: Dict[str, Any] = Depends(require_auth)):
    return {"is_admin": payload.get('is_admin', False)}


@api_router.get("/categories")
async def list_categories():
    try:
        res = supabase.table('categories').select('*').order('name').execute()
        data = res.data or []
        if not data:
            return [
                {"id": "baby-shower", "name": "Baby Shower", "slug": "baby-shower"},
                {"id": "birthday", "name": "Birthday", "slug": "birthday"},
                {"id": "ceremony", "name": "Ceremony", "slug": "ceremony"},
                {"id": "travel", "name": "Travel", "slug": "travel"},
                {"id": "family-gathering", "name": "Family Gathering", "slug": "family-gathering"},
                {"id": "festival", "name": "Festival", "slug": "festival"},
                {"id": "everyday-moments", "name": "Everyday Moments", "slug": "everyday-moments"},
            ]
        return data
    except Exception as e:
        logging.exception(f"list_categories failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.get("/occasions")
async def list_occasions(category: Optional[str] = None):
    try:
        q = supabase.table('occasions').select('*').order('event_date', desc=True)
        res = q.execute()
        items = [o for o in (res.data or []) if (o.get('visibility') or 'public') == 'public']
        if category and category.lower() != 'all':
            items = [o for o in items if (o.get('category') or '').lower() == category.lower()]
        # Add album cover fallbacks
        approved = fetch_approved_photos_by_album()
        try:
            albums_res = supabase.table('albums').select('id,occasion_id,cover_photo_url,visibility').neq('visibility', 'draft').execute()
            albums_by_occ: Dict[str, List[str]] = {}
            for a in (albums_res.data or []):
                if not a.get('occasion_id'):
                    continue
                preview = a.get('cover_photo_url') or (approved.get(a['id']) or [None])[0]
                if preview:
                    albums_by_occ.setdefault(a['occasion_id'], []).append(preview)
            out = []
            for occ in items:
                if not occ.get('cover_image_url'):
                    photos = albums_by_occ.get(occ['id'], [])
                    if photos:
                        occ = {**occ, 'cover_image_url': photos[0]}
                out.append(occ)
            return out
        except Exception:
            return items
    except Exception as e:
        logging.exception(f"list_occasions failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.get("/occasions/{slug}")
async def get_occasion(slug: str):
    try:
        res = supabase.table('occasions').select('*').eq('slug', slug).limit(1).execute()
        data = res.data or []
        if not data:
            raise HTTPException(status_code=404, detail="Occasion not found")
        occ = data[0]
        # Linked albums
        try:
            albums_res = supabase.table('albums').select('*').eq('occasion_id', occ['id']).order('event_date', desc=True).execute()
            albums = [a for a in (albums_res.data or []) if (a.get('visibility') or 'public') != 'draft']
            approved = fetch_approved_photos_by_album()
            albums = [add_album_cover_fallback(a, approved) for a in albums]
        except Exception:
            albums = []
        return {"occasion": occ, "albums": albums}
    except HTTPException:
        raise
    except Exception as e:
        logging.exception(f"get_occasion failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.get("/albums")
async def list_albums(category: Optional[str] = None):
    try:
        res = supabase.table('albums').select('*').order('event_date', desc=True).execute()
        items = [a for a in (res.data or []) if (a.get('visibility') or 'public') == 'public']
        if category and category.lower() != 'all':
            items = [a for a in items if (a.get('category') or '').lower() == category.lower()]
        approved = fetch_approved_photos_by_album()
        items = [add_album_cover_fallback(a, approved) for a in items]
        # Photo counts
        stats: Dict[str, int] = {}
        try:
            count_res = supabase.table('photos').select('album_id,status').eq('status', 'approved').execute()
            for p in (count_res.data or []):
                stats[p['album_id']] = stats.get(p['album_id'], 0) + 1
        except Exception:
            pass
        for a in items:
            a['photo_count'] = stats.get(a['id'], 0)
        return items
    except Exception as e:
        logging.exception(f"list_albums failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.get("/albums/{slug}")
async def get_album(slug: str):
    try:
        res = supabase.table('albums').select('*').eq('slug', slug).limit(1).execute()
        data = res.data or []
        if not data:
            raise HTTPException(status_code=404, detail="Album not found")
        album = data[0]
        photos_res = supabase.table('photos').select('*').eq('album_id', album['id']).eq('status', 'approved').order('display_order').order('created_at').execute()
        photos = photos_res.data or []
        if not album.get('cover_photo_url') and photos:
            album['cover_photo_url'] = photos[0]['image_url']
        return {"album": album, "photos": photos}
    except HTTPException:
        raise
    except Exception as e:
        logging.exception(f"get_album failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.get("/timeline")
async def get_timeline():
    """Merged chronological feed: occasions + albums, grouped by year."""
    try:
        # Occasions
        occ_res = supabase.table('occasions').select('*').order('event_date', desc=True).execute()
        occasions = [o for o in (occ_res.data or []) if (o.get('visibility') or 'public') == 'public']
        # Albums (only standalone — not tied to an occasion that's already shown)
        alb_res = supabase.table('albums').select('*').order('event_date', desc=True).execute()
        albums = [a for a in (alb_res.data or []) if (a.get('visibility') or 'public') == 'public']

        approved = fetch_approved_photos_by_album()
        # Build occasion cover fallbacks via their first album with photos
        try:
            occ_albums = supabase.table('albums').select('id,occasion_id,cover_photo_url,visibility').neq('visibility', 'draft').execute()
            albums_by_occ: Dict[str, List[str]] = {}
            for a in (occ_albums.data or []):
                if not a.get('occasion_id'):
                    continue
                preview = a.get('cover_photo_url') or (approved.get(a['id']) or [None])[0]
                if preview:
                    albums_by_occ.setdefault(a['occasion_id'], []).append(preview)
        except Exception:
            albums_by_occ = {}

        entries = []
        for o in occasions:
            cover = o.get('cover_image_url') or (albums_by_occ.get(o['id'], [None])[0])
            entries.append({
                'type': 'occasion',
                'id': o['id'],
                'slug': o['slug'],
                'title': o['title'],
                'category': o.get('category'),
                'event_date': o.get('event_date'),
                'description': o.get('description'),
                'cover_image_url': cover,
                'dedicated_page_url': o.get('dedicated_page_url'),
            })
        # Albums without occasions in standalone view
        for a in albums:
            if a.get('occasion_id'):
                continue
            cover = a.get('cover_photo_url') or (approved.get(a['id']) or [None])[0]
            entries.append({
                'type': 'album',
                'id': a['id'],
                'slug': a['slug'],
                'title': a['title'],
                'category': a.get('category'),
                'event_date': a.get('event_date'),
                'description': a.get('description'),
                'cover_image_url': cover,
            })

        # Sort newest first; nulls last
        def sort_key(e):
            d = e.get('event_date')
            return (0 if d else 1, d or '')
        entries.sort(key=sort_key, reverse=False)
        # Reverse for descending while pushing nulls to bottom
        entries = sorted(entries, key=lambda e: (e.get('event_date') is None, e.get('event_date') or ''), reverse=False)
        entries = entries[::-1]
        # Push nulls to bottom after reverse
        with_date = [e for e in entries if e.get('event_date')]
        no_date = [e for e in entries if not e.get('event_date')]
        entries = with_date + no_date

        # Group by year
        groups: Dict[str, List[Dict[str, Any]]] = {}
        for e in entries:
            year = (e.get('event_date') or '')[:4] or 'Undated'
            groups.setdefault(year, []).append(e)
        ordered_years = sorted([y for y in groups.keys() if y != 'Undated'], reverse=True)
        if 'Undated' in groups:
            ordered_years.append('Undated')
        return [{'year': y, 'items': groups[y]} for y in ordered_years]
    except Exception as e:
        logging.exception(f"get_timeline failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.post("/photos")
async def create_photo(body: PhotoCreate, _admin: Dict[str, Any] = Depends(require_admin)):
    try:
        row = {
            'id': str(uuid.uuid4()),
            'album_id': body.album_id,
            'image_url': body.image_url,
            'caption': body.caption,
            'status': 'approved',
            'source': 'admin',
            'submitted_at': datetime.now(timezone.utc).isoformat(),
            'approved_at': datetime.now(timezone.utc).isoformat(),
        }
        res = supabase.table('photos').insert(row).execute()
        return (res.data or [row])[0]
    except Exception as e:
        logging.exception(f"create_photo failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


class UploadBase64Request(BaseModel):
    album_id: str
    filename: str
    content_type: str
    data_base64: str
    caption: Optional[str] = None


@api_router.post("/storage/upload")
async def upload_photo_base64(body: UploadBase64Request, _admin: Dict[str, Any] = Depends(require_admin)):
    """Upload a base64-encoded image to Supabase storage and create a photos row."""
    try:
        # Decode
        try:
            file_bytes = base64.b64decode(body.data_base64)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid base64 data")

        # Sanitize filename
        safe_name = body.filename.replace('/', '_').replace(' ', '_')
        path = f"albums/{body.album_id}/{int(datetime.now(timezone.utc).timestamp() * 1000)}-{safe_name}"

        # Upload
        try:
            supabase.storage.from_(STORAGE_BUCKET).upload(
                path=path,
                file=file_bytes,
                file_options={"content-type": body.content_type, "upsert": "true"},
            )
        except Exception as e:
            logging.exception(f"supabase storage upload failed: {e}")
            raise HTTPException(status_code=500, detail=f"Storage upload failed: {e}")

        image_url = public_storage_url(STORAGE_BUCKET, path)

        # Insert photo row
        row = {
            'id': str(uuid.uuid4()),
            'album_id': body.album_id,
            'image_url': image_url,
            'caption': body.caption,
            'status': 'approved',
            'source': 'admin',
            'submitted_at': datetime.now(timezone.utc).isoformat(),
            'approved_at': datetime.now(timezone.utc).isoformat(),
        }
        res = supabase.table('photos').insert(row).execute()
        return (res.data or [row])[0]
    except HTTPException:
        raise
    except Exception as e:
        logging.exception(f"upload_photo_base64 failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    mongo_client.close()
