from fastapi import FastAPI, APIRouter, HTTPException, Header, Depends
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import re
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

FEATURED_OCCASION_SLUG = 'red-dot-baby-shower'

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


class UploadBase64Photo(BaseModel):
    filename: str
    content_type: str
    data_base64: str
    caption: Optional[str] = None
    is_cover: bool = False


class UploadBase64Request(BaseModel):
    album_id: str
    photos: List[UploadBase64Photo]


class ContributeRequest(BaseModel):
    uploaded_by: Optional[str] = None
    photos: List[UploadBase64Photo]


class GenericUpload(BaseModel):
    filename: str
    content_type: str
    data_base64: str
    folder: Optional[str] = 'occasions'


class WishCreate(BaseModel):
    name: str
    message: str


class AlbumCreate(BaseModel):
    title: str
    category: Optional[str] = None
    event_date: Optional[str] = None
    description: Optional[str] = None
    cover_photo_url: Optional[str] = None
    occasion_id: Optional[str] = None
    visibility: Optional[str] = 'public'
    contribution_enabled: Optional[bool] = True


class AlbumPatch(BaseModel):
    visibility: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None
    contribution_enabled: Optional[bool] = None
    cover_photo_url: Optional[str] = None


class OccasionCreate(BaseModel):
    title: str
    category: str
    event_date: Optional[str] = None
    description: Optional[str] = None
    cover_image_url: Optional[str] = None
    dedicated_page_url: Optional[str] = None
    visibility: Optional[str] = 'public'
    template_key: Optional[str] = 'classic-story'
    template_config: Optional[Dict[str, Any]] = None


class OccasionPatch(BaseModel):
    visibility: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None
    cover_image_url: Optional[str] = None
    template_key: Optional[str] = None
    template_config: Optional[Dict[str, Any]] = None


class CategoryCreate(BaseModel):
    name: str


class PhotoPatch(BaseModel):
    status: Optional[str] = None  # approved | rejected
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
# Helpers
# =====================
def slugify(value: str) -> str:
    s = re.sub(r'[^a-zA-Z0-9]+', '-', value.strip().lower())
    return s.strip('-')


def public_storage_url(bucket: str, path: str) -> str:
    return f"{SUPABASE_URL}/storage/v1/object/public/{bucket}/{path}"


def upload_image_bytes(album_id: str, p: UploadBase64Photo) -> str:
    try:
        file_bytes = base64.b64decode(p.data_base64)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid base64 data")
    safe_name = p.filename.replace('/', '_').replace(' ', '_') or 'photo.jpg'
    path = f"albums/{album_id}/{int(datetime.now(timezone.utc).timestamp() * 1000)}-{uuid.uuid4().hex[:6]}-{safe_name}"
    supabase.storage.from_(STORAGE_BUCKET).upload(
        path=path,
        file=file_bytes,
        file_options={"content-type": p.content_type, "upsert": "true"},
    )
    return public_storage_url(STORAGE_BUCKET, path)


def fetch_approved_photos_by_album() -> Dict[str, List[str]]:
    try:
        res = supabase.table('photos').select('album_id,image_url,status').eq('status', 'approved').execute()
        grouped: Dict[str, List[str]] = {}
        for p in (res.data or []):
            grouped.setdefault(p['album_id'], []).append(p['image_url'])
        return grouped
    except Exception:
        return {}


def add_album_cover_fallback(album: Dict[str, Any], approved_photos_by_album: Dict[str, List[str]]) -> Dict[str, Any]:
    if album.get('cover_photo_url'):
        return album
    photos = approved_photos_by_album.get(album['id'], [])
    if photos:
        return {**album, 'cover_photo_url': photos[0]}
    return album


# =====================
# Routes - Auth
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
    return TokenResponse(token=create_jwt(is_admin=True), is_admin=True)


@api_router.get("/auth/me")
async def auth_me(payload: Dict[str, Any] = Depends(require_auth)):
    return {"is_admin": payload.get('is_admin', False)}


# =====================
# Routes - Categories
# =====================
@api_router.get("/categories")
async def list_categories():
    try:
        res = supabase.table('categories').select('*').order('name').execute()
        return res.data or []
    except Exception as e:
        logging.exception(f"list_categories failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.post("/categories")
async def create_category(body: CategoryCreate, _admin=Depends(require_admin)):
    try:
        slug = slugify(body.name)
        row = {'name': body.name.strip(), 'slug': slug}
        res = supabase.table('categories').insert(row).execute()
        return (res.data or [row])[0]
    except Exception as e:
        logging.exception(f"create_category failed: {e}")
        raise HTTPException(status_code=400, detail=str(e))


# =====================
# Routes - Occasions
# =====================
@api_router.get("/occasions")
async def list_occasions(category: Optional[str] = None, include_drafts: bool = False):
    try:
        res = supabase.table('occasions').select('*').order('event_date', desc=True).execute()
        items = list(res.data or [])
        if not include_drafts:
            items = [o for o in items if (o.get('visibility') or 'public') == 'public']
        if category and category.lower() != 'all':
            items = [o for o in items if (o.get('category') or '').lower() == category.lower()]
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


@api_router.get("/occasions/featured")
async def get_featured_occasion():
    try:
        res = supabase.table('occasions').select('*').eq('slug', FEATURED_OCCASION_SLUG).limit(1).execute()
        data = res.data or []
        return data[0] if data else None
    except Exception:
        return None


@api_router.get("/occasions/{slug}")
async def get_occasion(slug: str):
    try:
        res = supabase.table('occasions').select('*').eq('slug', slug).limit(1).execute()
        data = res.data or []
        if not data:
            raise HTTPException(status_code=404, detail="Occasion not found")
        occ = data[0]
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


@api_router.post("/occasions")
async def create_occasion(body: OccasionCreate, _admin=Depends(require_admin)):
    try:
        row = {
            'title': body.title.strip(),
            'slug': slugify(body.title),
            'category': body.category.strip(),
            'event_date': body.event_date or None,
            'description': body.description,
            'cover_image_url': body.cover_image_url,
            'dedicated_page_url': body.dedicated_page_url,
            'visibility': body.visibility or 'public',
            'template_key': body.template_key or 'classic-story',
            'template_config': body.template_config or {},
        }
        res = supabase.table('occasions').insert(row).execute()
        return (res.data or [row])[0]
    except Exception as e:
        logging.exception(f"create_occasion failed: {e}")
        raise HTTPException(status_code=400, detail=str(e))


@api_router.patch("/occasions/{occasion_id}")
async def patch_occasion(occasion_id: str, body: OccasionPatch, _admin=Depends(require_admin)):
    try:
        update = {k: v for k, v in body.dict().items() if v is not None}
        if not update:
            raise HTTPException(status_code=400, detail="Nothing to update")
        res = supabase.table('occasions').update(update).eq('id', occasion_id).execute()
        data = res.data or []
        if not data:
            raise HTTPException(status_code=404, detail="Occasion not found")
        return data[0]
    except HTTPException:
        raise
    except Exception as e:
        logging.exception(f"patch_occasion failed: {e}")
        raise HTTPException(status_code=400, detail=str(e))


# =====================
# Routes - Albums
# =====================
@api_router.get("/albums")
async def list_albums(category: Optional[str] = None, include_drafts: bool = False):
    try:
        res = supabase.table('albums').select('*').order('event_date', desc=True).execute()
        items = list(res.data or [])
        if not include_drafts:
            items = [a for a in items if (a.get('visibility') or 'public') == 'public']
        if category and category.lower() != 'all':
            items = [a for a in items if (a.get('category') or '').lower() == category.lower()]
        approved = fetch_approved_photos_by_album()
        items = [add_album_cover_fallback(a, approved) for a in items]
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


@api_router.post("/albums")
async def create_album(body: AlbumCreate, _admin=Depends(require_admin)):
    try:
        row = {
            'title': body.title.strip(),
            'slug': slugify(body.title),
            'category': body.category,
            'event_date': body.event_date or None,
            'description': body.description,
            'cover_photo_url': body.cover_photo_url,
            'occasion_id': body.occasion_id,
            'visibility': body.visibility or 'public',
            'contribution_enabled': body.contribution_enabled if body.contribution_enabled is not None else True,
        }
        res = supabase.table('albums').insert(row).execute()
        return (res.data or [row])[0]
    except Exception as e:
        logging.exception(f"create_album failed: {e}")
        raise HTTPException(status_code=400, detail=str(e))


@api_router.patch("/albums/{album_id}")
async def patch_album(album_id: str, body: AlbumPatch, _admin=Depends(require_admin)):
    try:
        update = {k: v for k, v in body.dict().items() if v is not None}
        if not update:
            raise HTTPException(status_code=400, detail="Nothing to update")
        res = supabase.table('albums').update(update).eq('id', album_id).execute()
        data = res.data or []
        if not data:
            raise HTTPException(status_code=404, detail="Album not found")
        return data[0]
    except HTTPException:
        raise
    except Exception as e:
        logging.exception(f"patch_album failed: {e}")
        raise HTTPException(status_code=400, detail=str(e))


# =====================
# Routes - Timeline + Dashboard
# =====================
@api_router.get("/timeline")
async def get_timeline():
    try:
        occ_res = supabase.table('occasions').select('*').order('event_date', desc=True).execute()
        occasions = [o for o in (occ_res.data or []) if (o.get('visibility') or 'public') == 'public']
        alb_res = supabase.table('albums').select('*').order('event_date', desc=True).execute()
        albums = [a for a in (alb_res.data or []) if (a.get('visibility') or 'public') == 'public']
        approved = fetch_approved_photos_by_album()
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
                'id': o['id'], 'slug': o['slug'], 'title': o['title'],
                'category': o.get('category'), 'event_date': o.get('event_date'),
                'description': o.get('description'), 'cover_image_url': cover,
                'dedicated_page_url': o.get('dedicated_page_url'),
                'is_featured': o.get('slug') == FEATURED_OCCASION_SLUG,
            })
        for a in albums:
            if a.get('occasion_id'):
                continue
            cover = a.get('cover_photo_url') or (approved.get(a['id']) or [None])[0]
            entries.append({
                'type': 'album',
                'id': a['id'], 'slug': a['slug'], 'title': a['title'],
                'category': a.get('category'), 'event_date': a.get('event_date'),
                'description': a.get('description'), 'cover_image_url': cover,
            })

        with_date = sorted([e for e in entries if e.get('event_date')], key=lambda e: e['event_date'], reverse=True)
        no_date = [e for e in entries if not e.get('event_date')]
        entries = with_date + no_date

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


@api_router.get("/dashboard")
async def get_dashboard(_admin=Depends(require_admin)):
    try:
        albs_res = supabase.table('albums').select('id,visibility').execute()
        albums = albs_res.data or []
        occ_res = supabase.table('occasions').select('id,visibility').execute()
        occasions = occ_res.data or []
        photos_res = supabase.table('photos').select('id,status,source').execute()
        photos = photos_res.data or []
        return {
            'public_albums': sum(1 for a in albums if (a.get('visibility') or 'public') == 'public'),
            'draft_albums': sum(1 for a in albums if (a.get('visibility') or 'public') == 'draft'),
            'hidden_albums': sum(1 for a in albums if (a.get('visibility') or 'public') == 'hidden'),
            'public_occasions': sum(1 for o in occasions if (o.get('visibility') or 'public') == 'public'),
            'draft_occasions': sum(1 for o in occasions if (o.get('visibility') or 'public') == 'draft'),
            'pending_photos': sum(1 for p in photos if p.get('status') == 'pending'),
            'approved_photos': sum(1 for p in photos if p.get('status') == 'approved'),
            'total_photos': len(photos),
            'guest_photos': sum(1 for p in photos if p.get('source') == 'guest'),
        }
    except Exception as e:
        logging.exception(f"get_dashboard failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.get("/stats/public")
async def get_public_stats():
    try:
        albs = supabase.table('albums').select('id,visibility').execute().data or []
        occs = supabase.table('occasions').select('id,visibility').execute().data or []
        return {
            'occasions': sum(1 for o in occs if (o.get('visibility') or 'public') == 'public'),
            'albums': sum(1 for a in albs if (a.get('visibility') or 'public') == 'public'),
        }
    except Exception:
        return {'occasions': 0, 'albums': 0}


# =====================
# Routes - Photos
# =====================
@api_router.get("/photos/pending")
async def list_pending_photos(_admin=Depends(require_admin)):
    try:
        res = supabase.table('photos').select('*').eq('status', 'pending').order('submitted_at').execute()
        photos = res.data or []
        # Attach album info
        if photos:
            album_ids = list({p['album_id'] for p in photos})
            albs = supabase.table('albums').select('id,title,slug').in_('id', album_ids).execute().data or []
            by_id = {a['id']: a for a in albs}
            for p in photos:
                a = by_id.get(p['album_id'])
                p['album_title'] = a['title'] if a else None
                p['album_slug'] = a['slug'] if a else None
        return photos
    except Exception as e:
        logging.exception(f"list_pending_photos failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.patch("/photos/{photo_id}")
async def patch_photo(photo_id: str, body: PhotoPatch, _admin=Depends(require_admin)):
    try:
        update = {k: v for k, v in body.dict().items() if v is not None}
        if 'status' in update and update['status'] == 'approved':
            update['approved_at'] = datetime.now(timezone.utc).isoformat()
        if not update:
            raise HTTPException(status_code=400, detail="Nothing to update")
        res = supabase.table('photos').update(update).eq('id', photo_id).execute()
        data = res.data or []
        if not data:
            raise HTTPException(status_code=404, detail="Photo not found")
        return data[0]
    except HTTPException:
        raise
    except Exception as e:
        logging.exception(f"patch_photo failed: {e}")
        raise HTTPException(status_code=400, detail=str(e))


@api_router.delete("/photos/{photo_id}")
async def delete_photo(photo_id: str, _admin=Depends(require_admin)):
    try:
        supabase.table('photos').delete().eq('id', photo_id).execute()
        return {'ok': True}
    except Exception as e:
        logging.exception(f"delete_photo failed: {e}")
        raise HTTPException(status_code=400, detail=str(e))


@api_router.post("/storage/upload")
async def upload_photos_admin(body: UploadBase64Request, _admin=Depends(require_admin)):
    """Admin: upload one or many photos to an album."""
    try:
        if not body.photos:
            raise HTTPException(status_code=400, detail="No photos provided")
        results = []
        cover_url = None
        for p in body.photos:
            image_url = upload_image_bytes(body.album_id, p)
            row = {
                'album_id': body.album_id,
                'image_url': image_url,
                'caption': p.caption,
                'status': 'approved',
                'source': 'admin',
                'submitted_at': datetime.now(timezone.utc).isoformat(),
                'approved_at': datetime.now(timezone.utc).isoformat(),
            }
            res = supabase.table('photos').insert(row).execute()
            results.append((res.data or [row])[0])
            if p.is_cover and cover_url is None:
                cover_url = image_url
        if cover_url:
            supabase.table('albums').update({'cover_photo_url': cover_url}).eq('id', body.album_id).execute()
        return results
    except HTTPException:
        raise
    except Exception as e:
        logging.exception(f"upload_photos_admin failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.post("/contribute/{album_slug}")
async def contribute_photos(album_slug: str, body: ContributeRequest):
    """Public guest contribution endpoint - no auth needed."""
    try:
        a = supabase.table('albums').select('id,slug,contribution_enabled,visibility').eq('slug', album_slug).limit(1).execute()
        adata = a.data or []
        if not adata:
            raise HTTPException(status_code=404, detail="Album not found")
        album = adata[0]
        if album.get('contribution_enabled') is False:
            raise HTTPException(status_code=403, detail="This album is not accepting guest uploads")
        if (album.get('visibility') or 'public') == 'draft':
            raise HTTPException(status_code=403, detail="Album not available for contributions")
        if not body.photos:
            raise HTTPException(status_code=400, detail="No photos provided")

        uploaded = []
        for p in body.photos:
            image_url = upload_image_bytes(album['id'], p)
            row = {
                'album_id': album['id'],
                'image_url': image_url,
                'caption': p.caption,
                'uploaded_by': body.uploaded_by,
                'status': 'pending',
                'source': 'guest',
                'submitted_at': datetime.now(timezone.utc).isoformat(),
            }
            res = supabase.table('photos').insert(row).execute()
            uploaded.append((res.data or [row])[0])
        return uploaded
    except HTTPException:
        raise
    except Exception as e:
        logging.exception(f"contribute_photos failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.post("/upload")
async def upload_generic_image(body: GenericUpload, _admin=Depends(require_admin)):
    """Admin: upload a single image (e.g. occasion cover) to Supabase storage and return public URL."""
    try:
        try:
            file_bytes = base64.b64decode(body.data_base64)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid base64 data")
        folder = (body.folder or 'occasions').strip('/') or 'occasions'
        safe_name = body.filename.replace('/', '_').replace(' ', '_') or 'image.jpg'
        path = f"{folder}/{int(datetime.now(timezone.utc).timestamp() * 1000)}-{uuid.uuid4().hex[:6]}-{safe_name}"
        supabase.storage.from_(STORAGE_BUCKET).upload(
            path=path,
            file=file_bytes,
            file_options={"content-type": body.content_type, "upsert": "true"},
        )
        return {"url": public_storage_url(STORAGE_BUCKET, path)}
    except HTTPException:
        raise
    except Exception as e:
        logging.exception(f"upload_generic_image failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.get("/wishes/{occasion_id}")
async def list_wishes(occasion_id: str):
    try:
        cursor = db.wishes.find({"occasion_id": occasion_id}, {"_id": 0}).sort("created_at", -1)
        return [w async for w in cursor]
    except Exception as e:
        logging.exception(f"list_wishes failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.post("/wishes/{occasion_id}")
async def create_wish(occasion_id: str, body: WishCreate):
    name = body.name.strip()
    message = body.message.strip()
    if not name or not message:
        raise HTTPException(status_code=400, detail="Name and message are required")
    if len(name) > 60 or len(message) > 600:
        raise HTTPException(status_code=400, detail="Wish is too long")
    doc = {
        "id": str(uuid.uuid4()),
        "occasion_id": occasion_id,
        "name": name,
        "message": message,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.wishes.insert_one(doc)
    return {k: v for k, v in doc.items() if k != "_id"}


@api_router.delete("/wishes/{wish_id}")
async def delete_wish(wish_id: str, _admin=Depends(require_admin)):
    await db.wishes.delete_one({"id": wish_id})
    return {"ok": True}



# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    mongo_client.close()
