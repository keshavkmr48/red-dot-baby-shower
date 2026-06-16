"""Iteration 2 backend tests: stats, featured, dashboard, pending,
admin album/occasion CRUD, and guest contribute flow.

Cleanup policy: NEVER hard-delete. Set albums back to visibility='public'
(restoring originals), set test occasions to visibility='hidden',
and contributed guest photos to status='rejected'.
"""
import os
import time
import base64
import pytest
import requests

with open('/app/frontend/.env') as f:
    for line in f:
        if line.startswith('EXPO_PUBLIC_BACKEND_URL='):
            BASE_URL = line.split('=', 1)[1].strip().rstrip('/')
            break

PASSCODE = '1234'
TINY_PNG_B64 = (
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Z3lBeYAAAAASUVORK5CYII='
)


@pytest.fixture(scope='session')
def admin_token():
    r = requests.post(f"{BASE_URL}/api/auth/passcode", json={"passcode": PASSCODE}, timeout=15)
    assert r.status_code == 200, r.text
    return r.json()['token']


@pytest.fixture(scope='session')
def admin_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}"}


# ============ Public read endpoints ============
class TestPublicReadEndpoints:
    def test_stats_public(self):
        r = requests.get(f"{BASE_URL}/api/stats/public", timeout=15)
        assert r.status_code == 200
        j = r.json()
        assert 'occasions' in j and 'albums' in j
        assert isinstance(j['occasions'], int)
        assert isinstance(j['albums'], int)
        assert j['occasions'] >= 1 and j['albums'] >= 1

    def test_occasions_featured(self):
        r = requests.get(f"{BASE_URL}/api/occasions/featured", timeout=15)
        assert r.status_code == 200
        j = r.json()
        assert j is not None
        assert j.get('slug') == 'red-dot-baby-shower'


# ============ Auth-gated endpoints ============
class TestAuthGated:
    def test_dashboard_unauth(self):
        r = requests.get(f"{BASE_URL}/api/dashboard", timeout=15)
        assert r.status_code == 401

    def test_dashboard_with_admin(self, admin_headers):
        r = requests.get(f"{BASE_URL}/api/dashboard", headers=admin_headers, timeout=15)
        assert r.status_code == 200
        j = r.json()
        for key in ('public_albums', 'public_occasions', 'pending_photos',
                    'approved_photos', 'total_photos', 'guest_photos',
                    'draft_albums', 'hidden_albums', 'draft_occasions'):
            assert key in j, f"missing {key}"
            assert isinstance(j[key], int)

    def test_pending_unauth(self):
        r = requests.get(f"{BASE_URL}/api/photos/pending", timeout=15)
        assert r.status_code == 401

    def test_pending_with_admin(self, admin_headers):
        r = requests.get(f"{BASE_URL}/api/photos/pending", headers=admin_headers, timeout=15)
        assert r.status_code == 200
        assert isinstance(r.json(), list)


# ============ Album admin CRUD (no hard-delete) ============
class TestAlbumAdminFlow:
    """Create a NEW test album (visibility=draft so it won't appear publicly),
    then PATCH to 'hidden' to keep it out of all lists. We do NOT delete
    or modify existing live albums.
    """
    def test_create_then_hide(self, admin_headers):
        ts = int(time.time())
        title = f"TEST_QA_Album_{ts}"
        body = {
            "title": title,
            "category": "Everyday Moments",
            "description": "QA smoke - safe to delete",
            "visibility": "draft",
            "contribution_enabled": False,
        }
        r = requests.post(f"{BASE_URL}/api/albums", json=body, headers=admin_headers, timeout=20)
        assert r.status_code == 200, r.text
        album = r.json()
        assert album.get('slug', '').startswith('test-qa-album-')
        assert album.get('visibility') == 'draft'
        album_id = album['id']

        # Ensure draft album NOT in public listing
        r2 = requests.get(f"{BASE_URL}/api/albums", timeout=15)
        assert all(a['id'] != album_id for a in r2.json())

        # Cleanup: PATCH to hidden (do not leave a draft floating)
        p = requests.patch(
            f"{BASE_URL}/api/albums/{album_id}",
            json={"visibility": "hidden"},
            headers=admin_headers,
            timeout=15,
        )
        assert p.status_code == 200, p.text
        assert p.json().get('visibility') == 'hidden'

    def test_patch_unauth(self):
        r = requests.patch(
            f"{BASE_URL}/api/albums/00000000-0000-0000-0000-000000000000",
            json={"visibility": "draft"},
            timeout=15,
        )
        assert r.status_code == 401


# ============ Occasion admin CRUD ============
class TestOccasionAdminFlow:
    def test_create_then_hide(self, admin_headers):
        ts = int(time.time())
        title = f"TEST_QA_Occasion_{ts}"
        body = {
            "title": title,
            "category": "Everyday Moments",
            "description": "QA smoke",
            "visibility": "draft",
        }
        r = requests.post(f"{BASE_URL}/api/occasions", json=body, headers=admin_headers, timeout=20)
        assert r.status_code == 200, r.text
        occ = r.json()
        assert occ.get('slug', '').startswith('test-qa-occasion-')
        assert occ.get('visibility') == 'draft'
        occ_id = occ['id']

        # Patch to hidden
        p = requests.patch(
            f"{BASE_URL}/api/occasions/{occ_id}",
            json={"visibility": "hidden"},
            headers=admin_headers,
            timeout=15,
        )
        assert p.status_code == 200, p.text
        assert p.json().get('visibility') == 'hidden'

        # Verify it's not in public listing
        lst = requests.get(f"{BASE_URL}/api/occasions", timeout=15).json()
        assert all(o['id'] != occ_id for o in lst)


# ============ Guest contribute flow ============
class TestContributeFlow:
    def test_contribute_then_reject(self, admin_headers):
        body = {
            "uploaded_by": "QA Tester",
            "photos": [{
                "filename": "TEST_qa_contribute.png",
                "content_type": "image/png",
                "data_base64": TINY_PNG_B64,
                "caption": "TEST_qa_contribute_to_be_rejected",
            }],
        }
        r = requests.post(
            f"{BASE_URL}/api/contribute/baby-shower",
            json=body,
            timeout=30,
        )
        assert r.status_code == 200, r.text
        uploaded = r.json()
        assert isinstance(uploaded, list) and len(uploaded) == 1
        photo = uploaded[0]
        assert photo.get('status') == 'pending'
        assert photo.get('source') == 'guest'
        assert photo.get('uploaded_by') == 'QA Tester'
        photo_id = photo['id']

        # Verify appears in pending list
        pend = requests.get(f"{BASE_URL}/api/photos/pending", headers=admin_headers, timeout=15)
        assert pend.status_code == 200
        ids = [p['id'] for p in pend.json()]
        assert photo_id in ids

        # Cleanup: reject (do not delete)
        rej = requests.patch(
            f"{BASE_URL}/api/photos/{photo_id}",
            json={"status": "rejected"},
            headers=admin_headers,
            timeout=15,
        )
        assert rej.status_code == 200, rej.text
        assert rej.json().get('status') == 'rejected'

    def test_contribute_unknown_album_404(self):
        body = {"uploaded_by": "x", "photos": [{
            "filename": "x.png", "content_type": "image/png", "data_base64": TINY_PNG_B64,
        }]}
        r = requests.post(f"{BASE_URL}/api/contribute/no-such-album-xyz", json=body, timeout=15)
        assert r.status_code == 404
