"""Backend API tests for Little Chapters (Family Memories) app."""
import os
import base64
import pytest
import requests

BASE_URL = os.environ.get('EXPO_BACKEND_URL') or os.environ.get('EXPO_PUBLIC_BACKEND_URL')
if not BASE_URL:
    # Fall back to reading frontend .env
    with open('/app/frontend/.env') as f:
        for line in f:
            if line.startswith('EXPO_PUBLIC_BACKEND_URL='):
                BASE_URL = line.split('=', 1)[1].strip()
                break
BASE_URL = (BASE_URL or '').rstrip('/')
PASSCODE = '1234'

# Tiny 1x1 transparent PNG
TINY_PNG_B64 = (
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Z3lBeYAAAAASUVORK5CYII='
)


@pytest.fixture(scope='session')
def admin_token():
    r = requests.post(f"{BASE_URL}/api/auth/passcode", json={"passcode": PASSCODE}, timeout=15)
    assert r.status_code == 200, r.text
    j = r.json()
    assert j.get('is_admin') is True
    assert isinstance(j.get('token'), str) and len(j['token']) > 10
    return j['token']


# --- Auth ---
class TestAuth:
    def test_passcode_correct(self):
        r = requests.post(f"{BASE_URL}/api/auth/passcode", json={"passcode": PASSCODE}, timeout=15)
        assert r.status_code == 200
        j = r.json()
        assert j['is_admin'] is True
        assert 'token' in j

    def test_passcode_wrong(self):
        r = requests.post(f"{BASE_URL}/api/auth/passcode", json={"passcode": "0000"}, timeout=15)
        assert r.status_code == 401

    def test_me_with_token(self, admin_token):
        r = requests.get(f"{BASE_URL}/api/auth/me", headers={"Authorization": f"Bearer {admin_token}"}, timeout=15)
        assert r.status_code == 200
        assert r.json().get('is_admin') is True

    def test_me_without_token(self):
        r = requests.get(f"{BASE_URL}/api/auth/me", timeout=15)
        assert r.status_code == 401


# --- Categories ---
class TestCategories:
    def test_list(self):
        r = requests.get(f"{BASE_URL}/api/categories", timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list) and len(data) > 0
        assert all('name' in c for c in data)


# --- Occasions ---
class TestOccasions:
    def test_list_public(self):
        r = requests.get(f"{BASE_URL}/api/occasions", timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        slugs = [o.get('slug') for o in data]
        assert 'red-dot-baby-shower' in slugs

    def test_filter_baby_shower(self):
        r = requests.get(f"{BASE_URL}/api/occasions", params={"category": "Baby Shower"}, timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list) and len(data) > 0
        assert any(o.get('slug') == 'red-dot-baby-shower' for o in data)
        for o in data:
            assert (o.get('category') or '').lower() == 'baby shower'

    def test_get_red_dot_baby_shower(self):
        r = requests.get(f"{BASE_URL}/api/occasions/red-dot-baby-shower", timeout=15)
        assert r.status_code == 200
        j = r.json()
        assert 'occasion' in j and 'albums' in j
        assert j['occasion']['slug'] == 'red-dot-baby-shower'
        assert isinstance(j['albums'], list)

    def test_get_unknown_404(self):
        r = requests.get(f"{BASE_URL}/api/occasions/does-not-exist-xyz", timeout=15)
        assert r.status_code == 404


# --- Albums ---
class TestAlbums:
    def test_list_public(self):
        r = requests.get(f"{BASE_URL}/api/albums", timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list) and len(data) > 0
        for a in data:
            assert 'photo_count' in a
            assert isinstance(a['photo_count'], int)

    def test_filter_category(self):
        r = requests.get(f"{BASE_URL}/api/albums", params={"category": "Baby Shower"}, timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)

    def test_get_baby_shower(self):
        r = requests.get(f"{BASE_URL}/api/albums/baby-shower", timeout=15)
        assert r.status_code == 200
        j = r.json()
        assert 'album' in j and 'photos' in j
        assert j['album']['slug'] == 'baby-shower'
        for p in j['photos']:
            assert p.get('status', 'approved') == 'approved'


# --- Timeline ---
class TestTimeline:
    def test_year_grouped(self):
        r = requests.get(f"{BASE_URL}/api/timeline", timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list) and len(data) > 0
        for g in data:
            assert 'year' in g and 'items' in g
            assert isinstance(g['items'], list)
        # Has at least one year group with items
        all_items = sum((g['items'] for g in data), [])
        assert len(all_items) >= 2


# --- Storage upload (admin only) ---
class TestStorageUpload:
    def test_requires_admin(self):
        body = {
            "album_id": "00000000-0000-0000-0000-000000000000",
            "photos": [{
                "filename": "test.png",
                "content_type": "image/png",
                "data_base64": TINY_PNG_B64,
            }],
        }
        r = requests.post(f"{BASE_URL}/api/storage/upload", json=body, timeout=15)
        assert r.status_code == 401

    def test_upload_and_cleanup(self, admin_token):
        # Find baby-shower album_id
        r = requests.get(f"{BASE_URL}/api/albums/baby-shower", timeout=15)
        assert r.status_code == 200
        album_id = r.json()['album']['id']

        body = {
            "album_id": album_id,
            "photos": [{
                "filename": "TEST_pytest_tiny.png",
                "content_type": "image/png",
                "data_base64": TINY_PNG_B64,
                "caption": "TEST_pytest_upload_to_be_deleted",
            }],
        }
        up = requests.post(
            f"{BASE_URL}/api/storage/upload",
            json=body,
            headers={"Authorization": f"Bearer {admin_token}"},
            timeout=30,
        )
        assert up.status_code == 200, up.text
        results = up.json()
        assert isinstance(results, list) and len(results) == 1
        photo = results[0]
        assert photo.get('image_url', '').startswith('http')
        assert photo.get('status') == 'approved'
        photo_id = photo['id']
        image_url = photo['image_url']

        # Cleanup: delete from Supabase via service role using the same supabase client server-side?
        # We don't have a DELETE endpoint. Use direct Supabase REST with service role key.
        try:
            from dotenv import load_dotenv
            load_dotenv('/app/backend/.env')
            sb_url = os.environ['SUPABASE_URL']
            sb_key = os.environ['SUPABASE_SERVICE_ROLE_KEY']

            # Delete photo row
            d = requests.delete(
                f"{sb_url}/rest/v1/photos?id=eq.{photo_id}",
                headers={
                    "apikey": sb_key,
                    "Authorization": f"Bearer {sb_key}",
                    "Prefer": "return=minimal",
                },
                timeout=15,
            )
            assert d.status_code in (200, 204), f"row delete failed: {d.status_code} {d.text}"

            # Delete storage object
            # Image URL pattern: {SUPABASE_URL}/storage/v1/object/public/event-photos/{path}
            marker = '/storage/v1/object/public/event-photos/'
            assert marker in image_url
            path = image_url.split(marker, 1)[1]
            d2 = requests.delete(
                f"{sb_url}/storage/v1/object/event-photos/{path}",
                headers={
                    "apikey": sb_key,
                    "Authorization": f"Bearer {sb_key}",
                },
                timeout=15,
            )
            assert d2.status_code in (200, 204), f"object delete failed: {d2.status_code} {d2.text}"
        except Exception as e:
            pytest.fail(f"Cleanup failed - leaving test data behind: {e}")
