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
    try {
      const j = await res.json();
      detail = j.detail || detail;
    } catch {}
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
  photo_count?: number;
};

export type Photo = {
  id: string;
  album_id: string;
  image_url: string;
  caption: string | null;
  display_order: number | null;
};

export type Category = { id: string; name: string; slug: string };

export type TimelineGroup = {
  year: string;
  items: Array<
    Occasion & { type: 'occasion' | 'album' }
  >;
};

export const Memories = {
  passcode: (passcode: string) =>
    api<{ token: string; is_admin: boolean }>('/auth/passcode', { method: 'POST', body: { passcode } }),
  timeline: () => api<TimelineGroup[]>('/timeline'),
  categories: () => api<Category[]>('/categories'),
  occasions: (category?: string) =>
    api<Occasion[]>(`/occasions${category && category !== 'all' ? `?category=${encodeURIComponent(category)}` : ''}`),
  occasion: (slug: string) => api<{ occasion: Occasion; albums: Album[] }>(`/occasions/${slug}`),
  albums: (category?: string) =>
    api<Album[]>(`/albums${category && category !== 'all' ? `?category=${encodeURIComponent(category)}` : ''}`),
  album: (slug: string) => api<{ album: Album; photos: Photo[] }>(`/albums/${slug}`),
  uploadPhoto: (
    payload: { album_id: string; filename: string; content_type: string; data_base64: string; caption?: string },
    token: string
  ) => api('/storage/upload', { method: 'POST', body: payload, token }),
};
