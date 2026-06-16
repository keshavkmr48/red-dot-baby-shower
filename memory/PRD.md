# Little Chapters Mobile - PRD

## Overview
A React Native / Expo mobile version of chapterly.life ("Little Chapters") — a soothing, editorial family memories app for organising occasions, albums, photos, captions and a chronological life timeline. Mobile app connects to the user's existing Supabase backend via a FastAPI middleware that mirrors the web app's data model.

## Stack
- Frontend: Expo SDK 54 + expo-router
- Backend (middleware): FastAPI + supabase-py + python-jose (JWT)
- Database / Storage: User's existing Supabase project (tables: occasions, albums, photos, categories; storage bucket: event-photos)
- Auth: Custom passcode (mirrors web app's `MEMORIES_ADMIN_PASSCODE`); JWT issued on success and stored in AsyncStorage.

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
| `/(tabs)` (Timeline) | Year-grouped chronological feed |
| `/(tabs)/occasions` | Category chip filter + occasion cards |
| `/(tabs)/albums` | Category chips + 2-col album grid |
| `/(tabs)/profile` | Admin status, quick actions, sign-out |
| `/occasion/[slug]` | Hero scrim + description + linked albums |
| `/album/[slug]` | 3-col photo grid (tap = full lightbox) |
| `/photo-viewer` | Swipeable full-screen lightbox with caption |
| `/add-memory` | Admin: pick from library/camera, caption, upload to Supabase storage |

## Backend Endpoints (FastAPI, prefix `/api`)
- `POST /api/auth/passcode` – validate passcode, return JWT
- `GET /api/auth/me` – verify token
- `GET /api/categories`
- `GET /api/occasions?category=`
- `GET /api/occasions/{slug}`
- `GET /api/albums?category=`
- `GET /api/albums/{slug}`
- `GET /api/timeline` – year-grouped occasions + standalone albums
- `POST /api/photos` (admin) – create photo record
- `POST /api/storage/upload` (admin) – base64 → Supabase storage → photo row

## Out of scope (deferred)
- Public commenting / wishes ("Leave a Wish")
- Multi-user accounts; per-user permissions
- Editing/curating occasions or albums in-app (read + add photos only)
- Push notifications
