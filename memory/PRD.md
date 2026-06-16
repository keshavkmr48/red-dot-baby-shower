# Little Chapters Mobile - PRD

## Overview
A React Native / Expo mobile version of chapterly.life ("Little Chapters") — a soothing, editorial family memories app for organising occasions, albums, photos, captions and a chronological life timeline. The mobile app talks to the user's existing Supabase backend via a FastAPI middleware that mirrors the web app's data model and admin lifecycle.

## Stack
- Frontend: Expo SDK 54 + expo-router (file-based routing)
- Backend (middleware): FastAPI + supabase-py + python-jose (JWT)
- Database / Storage: User's existing Supabase project (tables: occasions, albums, photos, categories; storage bucket: event-photos)
- Auth: 4-digit family passcode (mirrors web app's `MEMORIES_ADMIN_PASSCODE`); JWT issued on success and persisted via AsyncStorage.

## Design System
Editorial Mobile LIGHT personality per `/app/design_guidelines.json`:
- Warm paper palette (cream surfaces, terracotta brand `#A65C47`)
- Playfair Display serif headings + DM Sans body
- Generous whitespace, hairline borders, no glassmorphism
- 4 bottom tabs (Feather icons): Timeline · Occasions · Albums · Profile

## Routes
| Route | Purpose |
| --- | --- |
| `/` | Auth-aware redirect |
| `/passcode` | 4-digit family passcode gate with shake-on-error |
| `/(tabs)` (Timeline) | Hero + public stats row + featured occasion + year-grouped chronological feed + recently added albums |
| `/(tabs)/occasions` | Category chip filter + occasion cards |
| `/(tabs)/albums` | Category chips + 2-col album grid |
| `/(tabs)/profile` | Dashboard stats + admin curate actions + browse links + sign-out |
| `/occasion/[slug]` | Hero scrim + description + linked albums |
| `/album/[slug]` | 3-col photo grid (tap = lightbox); contribute link share; description |
| `/photo-viewer` | Swipeable full-screen lightbox with caption |
| `/add-memory` | Admin: multi-pick + per-photo captions + cover selection → upload to Supabase storage |
| `/create-album` | Admin: form (title, category, date, occasion, visibility, contribution toggle, description) |
| `/create-occasion` | Admin: form (title, category, date, cover URL, visibility, description) |
| `/pending` | Admin: list pending guest uploads with approve/reject |
| `/manage-albums` | Admin: visibility cycle + share guest links |
| `/contribute/[slug]` | Public (no auth): guests pick photos + caption + name → submitted as pending |

## Backend Endpoints (FastAPI, prefix `/api`)
Public:
- `POST /api/auth/passcode` – validate passcode, return JWT
- `GET /api/auth/me`
- `GET /api/categories`, `GET /api/stats/public`
- `GET /api/occasions[?category=&include_drafts=]`, `GET /api/occasions/featured`, `GET /api/occasions/{slug}`
- `GET /api/albums[?category=&include_drafts=]`, `GET /api/albums/{slug}`
- `GET /api/timeline`
- `POST /api/contribute/{album_slug}` – guest uploads (no auth)

Admin (Bearer JWT):
- `POST /api/categories`
- `POST /api/occasions`, `PATCH /api/occasions/{id}`
- `POST /api/albums`, `PATCH /api/albums/{id}`
- `POST /api/storage/upload` – multi-photo with optional cover
- `GET /api/photos/pending`, `PATCH /api/photos/{id}`, `DELETE /api/photos/{id}`
- `GET /api/dashboard`

## Out of scope (deferred)
- 10+ rich occasion page templates (Red Dot Journey, Scrapbook, Letter, etc.)
- Edit existing album/occasion text in-app (visibility toggle only)
- Custom dedicated occasion page builder
- "Leave a wish" memory wall
- Multi-user accounts; per-user permissions
- Push notifications
