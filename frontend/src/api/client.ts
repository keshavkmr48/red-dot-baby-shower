const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;

type ApiOptions = {
  method?: string;
  body?: any;
  token?: string | null;
};

export async function api<T = any>(path: string, opts: ApiOptions = {}): Promise<T> {
  const { method = 'GET', body, token } = opts;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    let detail = res.statusText;
    try { const j = await res.json(); detail = j.detail || detail; } catch {}
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

// Types
export type Occasion = {
  id: string;
  title: string;
  slug: string;
  category: string;
  event_date: string | null;
  description: string | null;
  cover_image_url: string | null;
  dedicated_page_url: string | null;
  visibility?: 'draft' | 'public' | 'hidden';
  template_key?: string | null;
  template_config?: Record<string, any> | null;
};

export type Album = {
  id: string;
  occasion_id: string | null;
  title: string;
  slug: string;
  category: string | null;
  event_date: string | null;
  description: string | null;
  cover_photo_url: string | null;
  visibility?: 'draft' | 'public' | 'hidden';
  contribution_enabled?: boolean;
  photo_count?: number;
};

export type Photo = {
  id: string;
  album_id: string;
  image_url: string;
  caption: string | null;
  display_order: number | null;
  uploaded_by?: string | null;
  status?: 'pending' | 'approved' | 'rejected';
  source?: 'admin' | 'guest';
  album_title?: string | null;
  album_slug?: string | null;
};

export type Category = { id: string; name: string; slug: string };

export type TimelineGroup = {
  year: string;
  items: Array<Occasion & { type: 'occasion' | 'album'; is_featured?: boolean }>;
};

export type DashboardStats = {
  public_albums: number;
  draft_albums: number;
  hidden_albums: number;
  public_occasions: number;
  draft_occasions: number;
  pending_photos: number;
  approved_photos: number;
  total_photos: number;
  guest_photos: number;
};

export type UploadPhotoInput = {
  filename: string;
  content_type: string;
  data_base64: string;
  caption?: string;
  is_cover?: boolean;
};

export const Memories = {
  passcode: (passcode: string) =>
    api<{ token: string; is_admin: boolean }>('/auth/passcode', { method: 'POST', body: { passcode } }),
  timeline: () => api<TimelineGroup[]>('/timeline'),
  categories: () => api<Category[]>('/categories'),
  createCategory: (name: string, token: string) =>
    api<Category>('/categories', { method: 'POST', body: { name }, token }),
  publicStats: () => api<{ occasions: number; albums: number }>('/stats/public'),
  dashboard: (token: string) => api<DashboardStats>('/dashboard', { token }),

  featuredOccasion: () => api<Occasion | null>('/occasions/featured'),
  occasions: (category?: string, includeDrafts?: boolean) =>
    api<Occasion[]>(`/occasions${category && category !== 'all' ? `?category=${encodeURIComponent(category)}` : ''}${includeDrafts ? `${(category && category !== 'all') ? '&' : '?'}include_drafts=true` : ''}`),
  occasion: (slug: string) => api<{ occasion: Occasion; albums: Album[] }>(`/occasions/${slug}`),
  createOccasion: (payload: Partial<Occasion>, token: string) =>
    api<Occasion>('/occasions', { method: 'POST', body: payload, token }),
  patchOccasion: (id: string, body: Partial<Occasion>, token: string) =>
    api<Occasion>(`/occasions/${id}`, { method: 'PATCH', body, token }),

  albums: (category?: string, includeDrafts?: boolean) =>
    api<Album[]>(`/albums${category && category !== 'all' ? `?category=${encodeURIComponent(category)}` : ''}${includeDrafts ? `${(category && category !== 'all') ? '&' : '?'}include_drafts=true` : ''}`),
  album: (slug: string) => api<{ album: Album; photos: Photo[] }>(`/albums/${slug}`),
  createAlbum: (payload: Partial<Album>, token: string) =>
    api<Album>('/albums', { method: 'POST', body: payload, token }),
  patchAlbum: (id: string, body: Partial<Album>, token: string) =>
    api<Album>(`/albums/${id}`, { method: 'PATCH', body, token }),

  uploadPhotos: (album_id: string, photos: UploadPhotoInput[], token: string) =>
    api<Photo[]>('/storage/upload', { method: 'POST', body: { album_id, photos }, token }),
  pendingPhotos: (token: string) => api<Photo[]>('/photos/pending', { token }),
  reviewPhoto: (id: string, status: 'approved' | 'rejected', token: string) =>
    api<Photo>(`/photos/${id}`, { method: 'PATCH', body: { status }, token }),
  deletePhoto: (id: string, token: string) =>
    api<{ ok: true }>(`/photos/${id}`, { method: 'DELETE', token }),
  contribute: (album_slug: string, photos: UploadPhotoInput[], uploaded_by?: string) =>
    api<Photo[]>(`/contribute/${album_slug}`, { method: 'POST', body: { photos, uploaded_by } }),
  uploadImage: (
    payload: { filename: string; content_type: string; data_base64: string; folder?: string },
    token: string
  ) => api<{ url: string }>('/upload', { method: 'POST', body: payload, token }),
  listWishes: (occasion_id: string) =>
    api<Array<{ id: string; name: string; message: string; created_at: string }>>(`/wishes/${occasion_id}`),
  createWish: (occasion_id: string, name: string, message: string) =>
    api<{ id: string; name: string; message: string; created_at: string }>(`/wishes/${occasion_id}`, {
      method: 'POST',
      body: { name, message },
    }),
  deleteWish: (wish_id: string, token: string) =>
    api<{ ok: true }>(`/wishes/${wish_id}`, { method: 'DELETE', token }),
};
