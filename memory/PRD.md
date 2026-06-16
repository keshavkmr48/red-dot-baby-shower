# Little Chapters Mobile - PRD

## Overview
A React Native / Expo mobile version of chapterly.life ("Little Chapters") — a soothing, editorial family memories app for organising occasions, albums, photos, captions and a chronological life timeline. The mobile app talks to the user's existing Supabase backend via a FastAPI middleware that mirrors the web app's data model and admin lifecycle.

## Stack
- Frontend: Expo SDK 54 + expo-router (file-based routing)
- Backend (middleware): FastAPI + supabase-py + python-jose (JWT) + Motor (Mongo, used for wishes)
- Database / Storage: User's existing Supabase project (tables: occasions, albums, photos, categories; storage bucket: event-photos). Wishes are stored in MongoDB locally.
- Auth: 4-digit family passcode (mirrors web app's `MEMORIES_ADMIN_PASSCODE`); JWT issued on success and persisted via AsyncStorage.

## Design System
Editorial Mobile LIGHT personality per `/app/design_guidelines.json`:
- Warm paper palette (cream surfaces, terracotta brand `#A65C47`)
- Playfair Display serif headings + DM Sans body
- 4 bottom tabs (Feather icons): Timeline · Occasions · Albums · Profile
- Floating "+" Admin FAB on every tab opens a Curate bottom sheet (New Occasion / New Album / Pending Uploads / Manage Albums)

## Routes
| Route | Purpose |
| --- | --- |
| `/passcode` | 4-digit family passcode gate |
| `/(tabs)` (Timeline) | Hero + public stats row + featured occasion + year-grouped chronological feed + recently added albums |
| `/(tabs)/occasions` | Category chip filter + occasion cards |
| `/(tabs)/albums` | Category chips + 2-col album grid |
| `/(tabs)/profile` | Dashboard stats + admin curate actions + browse links + sign-out |
| `/occasion/[slug]` | Template-aware dedicated page: badge, hero, body, milestones, "Leave a Wish" memory wall (Red Dot Journey), albums; admin Edit button |
| `/edit-occasion/[slug]` | Admin: edit title/desc/cover/visibility + template + template-specific fields |
| `/album/[slug]` | 3-col photo grid; contribute link share; description |
| `/photo-viewer` | Swipeable lightbox with caption; admin trash button to delete photo |
| `/add-memory` | Admin: multi-pick + per-photo captions + mark cover |
| `/create-album` | Admin: form (title, category, date, occasion, visibility, contribution toggle) |
| `/create-occasion` | Admin: form + hero IMAGE PICKER (Supabase upload) + 11 templates + dynamic template fields |
| `/pending` | Admin: review guest uploads (approve / reject) |
| `/manage-albums` | Admin: visibility cycle + share guest links |
| `/contribute/[slug]` | Public guest contribute (multi-photo + name + per-photo captions) |

## Dedicated-Page Templates (11)
Classic Story · Photo First · Timeline · Invitation · Magazine Feature · Family Scrapbook · Minimal Gallery · Celebration · Travel Journal · Milestone Letter · Red Dot Journey

Each template renders a distinct hero + body layout; configurable copy + accent color via `template_config`.
Milestones array (`template_config.milestonesJson`) renders as a horizontal-leaning vertical stack with image, title, subtitle, description.

## Backend Endpoints (FastAPI, prefix `/api`)
Public:
- `POST /api/auth/passcode`, `GET /api/auth/me`
- `GET /api/categories`, `GET /api/stats/public`
- `GET /api/occasions`, `GET /api/occasions/featured`, `GET /api/occasions/{slug}`
- `GET /api/albums`, `GET /api/albums/{slug}`
- `GET /api/timeline`
- `POST /api/contribute/{album_slug}` – guest uploads
- `GET /api/wishes/{occasion_id}`, `POST /api/wishes/{occasion_id}` – memory wall

Admin (Bearer JWT):
- `POST /api/categories`
- `POST /api/occasions`, `PATCH /api/occasions/{id}` (incl. template_key/template_config)
- `POST /api/albums`, `PATCH /api/albums/{id}`
- `POST /api/storage/upload` (multi-photo to an album), `POST /api/upload` (single image -> URL)
- `GET /api/photos/pending`, `PATCH /api/photos/{id}`, `DELETE /api/photos/{id}`
- `DELETE /api/wishes/{id}`
- `GET /api/dashboard`

## Out of scope (deferred)
- 10+ rich template-specific extra image slots (only basic copy + accent)
- Edit album in-app (visibility toggle only)
- Multi-user accounts; per-user permissions
- Push notifications
