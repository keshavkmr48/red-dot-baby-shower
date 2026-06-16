// Mobile-adapted occasion templates (subset of fields from web app)
export type TemplateKey =
  | 'classic-story'
  | 'photo-first'
  | 'timeline'
  | 'invitation'
  | 'magazine-feature'
  | 'family-scrapbook'
  | 'minimal-gallery'
  | 'celebration'
  | 'travel-journal'
  | 'milestone-letter'
  | 'red-dot-journey';

export type TemplateField = {
  key: string;
  label: string;
  kind: 'text' | 'textarea' | 'color';
  defaultValue?: string;
  placeholder?: string;
};

export type TemplateDef = {
  key: TemplateKey;
  name: string;
  description: string;
  bestFor: string;
  accentColor: string;
  fields: TemplateField[];
};

export const templates: TemplateDef[] = [
  {
    key: 'classic-story',
    name: 'Classic Story',
    description: 'Balanced cover, story, date, and albums.',
    bestFor: 'Any family occasion',
    accentColor: '#8f4c3a',
    fields: [
      { key: 'eyebrow', label: 'Article eyebrow', kind: 'text', defaultValue: 'Family archive' },
      { key: 'intro', label: 'Intro paragraph', kind: 'textarea' },
      { key: 'sidebarNote', label: 'Sidebar note', kind: 'textarea' },
      { key: 'accentColor', label: 'Accent color', kind: 'color', defaultValue: '#8f4c3a' },
    ],
  },
  {
    key: 'photo-first',
    name: 'Photo First',
    description: 'Large visual opening with concise event details.',
    bestFor: 'Photo-heavy moments',
    accentColor: '#2f5d50',
    fields: [
      { key: 'heroLabel', label: 'Hero label', kind: 'text', defaultValue: 'Photo story' },
      { key: 'heroCaption', label: 'Hero caption', kind: 'textarea' },
      { key: 'pullQuote', label: 'Pull quote', kind: 'textarea' },
      { key: 'accentColor', label: 'Accent color', kind: 'color', defaultValue: '#2f5d50' },
    ],
  },
  {
    key: 'timeline',
    name: 'Timeline',
    description: 'A chronological memory page with chapter-like sections.',
    bestFor: 'Multi-part events',
    accentColor: '#6b4f8a',
    fields: [
      { key: 'chapterOne', label: 'Chapter 1 title', kind: 'text', defaultValue: 'The beginning' },
      { key: 'chapterOneText', label: 'Chapter 1 text', kind: 'textarea' },
      { key: 'chapterTwo', label: 'Chapter 2 title', kind: 'text', defaultValue: 'The gathering' },
      { key: 'chapterTwoText', label: 'Chapter 2 text', kind: 'textarea' },
      { key: 'chapterThree', label: 'Chapter 3 title', kind: 'text', defaultValue: 'What we remember' },
      { key: 'chapterThreeText', label: 'Chapter 3 text', kind: 'textarea' },
      { key: 'accentColor', label: 'Accent color', kind: 'color', defaultValue: '#6b4f8a' },
    ],
  },
  {
    key: 'invitation',
    name: 'Invitation Style',
    description: 'Formal, centered, and ceremonial.',
    bestFor: 'Ceremonies and rituals',
    accentColor: '#9a6a2f',
    fields: [
      { key: 'inviteLine', label: 'Invitation line', kind: 'text', defaultValue: 'You are invited to remember' },
      { key: 'hostLine', label: 'Host / family line', kind: 'text' },
      { key: 'ceremonyNote', label: 'Ceremony note', kind: 'textarea' },
      { key: 'dressCode', label: 'Footer note', kind: 'text' },
      { key: 'accentColor', label: 'Accent color', kind: 'color', defaultValue: '#9a6a2f' },
    ],
  },
  {
    key: 'magazine-feature',
    name: 'Magazine Feature',
    description: 'Editorial layout with quote and feature image.',
    bestFor: 'Big milestone stories',
    accentColor: '#344c77',
    fields: [
      { key: 'magazineSection', label: 'Magazine section', kind: 'text', defaultValue: 'Feature' },
      { key: 'dek', label: 'Article deck', kind: 'textarea' },
      { key: 'pullQuote', label: 'Pull quote', kind: 'textarea' },
      { key: 'byline', label: 'Byline', kind: 'text', defaultValue: 'Family archive' },
      { key: 'accentColor', label: 'Accent color', kind: 'color', defaultValue: '#344c77' },
    ],
  },
  {
    key: 'family-scrapbook',
    name: 'Family Scrapbook',
    description: 'Warm collage-inspired layout for casual memories.',
    bestFor: 'Family gatherings',
    accentColor: '#b65a46',
    fields: [
      { key: 'scrapbookLabel', label: 'Scrapbook label', kind: 'text', defaultValue: 'Scrapbook' },
      { key: 'stickyNote', label: 'Sticky note', kind: 'textarea' },
      { key: 'closingNote', label: 'Closing note', kind: 'textarea' },
      { key: 'accentColor', label: 'Accent color', kind: 'color', defaultValue: '#b65a46' },
    ],
  },
  {
    key: 'minimal-gallery',
    name: 'Minimal Gallery',
    description: 'Quiet gallery-led page with minimal copy.',
    bestFor: 'Albums with many photos',
    accentColor: '#3c4b42',
    fields: [
      { key: 'galleryLabel', label: 'Gallery label', kind: 'text', defaultValue: 'Minimal gallery' },
      { key: 'galleryIntro', label: 'Gallery intro', kind: 'textarea' },
      { key: 'accentColor', label: 'Accent color', kind: 'color', defaultValue: '#3c4b42' },
    ],
  },
  {
    key: 'celebration',
    name: 'Celebration',
    description: 'Bright, festive page for joyful occasions.',
    bestFor: 'Birthdays and festivals',
    accentColor: '#b3476b',
    fields: [
      { key: 'posterLine', label: 'Poster line', kind: 'text', defaultValue: 'Celebration' },
      { key: 'bigWord', label: 'Big side word', kind: 'text', defaultValue: 'Joy' },
      { key: 'memoryNote', label: 'Memory note', kind: 'textarea' },
      { key: 'accentColor', label: 'Accent color', kind: 'color', defaultValue: '#b3476b' },
    ],
  },
  {
    key: 'travel-journal',
    name: 'Travel Journal',
    description: 'Place, date, notes, and album links.',
    bestFor: 'Trips and outings',
    accentColor: '#316b7d',
    fields: [
      { key: 'place', label: 'Place', kind: 'text', placeholder: 'Bangalore' },
      { key: 'route', label: 'Route / area', kind: 'text' },
      { key: 'travelNote', label: 'Travel note', kind: 'textarea' },
      { key: 'weatherMood', label: 'Weather / mood', kind: 'text' },
      { key: 'accentColor', label: 'Accent color', kind: 'color', defaultValue: '#316b7d' },
    ],
  },
  {
    key: 'milestone-letter',
    name: 'Milestone Letter',
    description: 'Letter-like page for emotional milestones.',
    bestFor: 'Baby moments and personal notes',
    accentColor: '#87533f',
    fields: [
      { key: 'letterTo', label: 'Letter to', kind: 'text', defaultValue: 'Dear little one' },
      { key: 'openingLine', label: 'Opening line', kind: 'textarea' },
      { key: 'promise', label: 'Promise / wish', kind: 'textarea' },
      { key: 'signature', label: 'Signature', kind: 'text', defaultValue: 'With love' },
      { key: 'accentColor', label: 'Accent color', kind: 'color', defaultValue: '#87533f' },
    ],
  },
  {
    key: 'red-dot-journey',
    name: 'Red Dot Journey',
    description: 'Cinematic milestone journey for baby & life journeys.',
    bestFor: 'Baby milestones and personal journeys',
    accentColor: '#dc2626',
    fields: [
      { key: 'heroTitle', label: 'Hero title', kind: 'text', defaultValue: 'Before you meet our child, enter the journey.' },
      { key: 'heroSubtitle', label: 'Hero subtitle', kind: 'text', defaultValue: 'The story of a life that began as a tiny red dot.' },
      { key: 'journeyLabel', label: 'Journey label', kind: 'text', defaultValue: 'THE JOURNEY' },
      { key: 'journeyTitle', label: 'Journey title', kind: 'text', defaultValue: 'Nine Months Inside Love' },
      { key: 'journeyIntro', label: 'Journey intro', kind: 'textarea' },
      { key: 'footerTitle', label: 'Footer title', kind: 'text', defaultValue: 'From Red Dot to Forever' },
      { key: 'footerText', label: 'Footer text', kind: 'textarea' },
      { key: 'creators', label: 'Creators / family names', kind: 'text', defaultValue: 'Shilpi & Keshav' },
      { key: 'accentColor', label: 'Accent color', kind: 'color', defaultValue: '#dc2626' },
    ],
  },
];

export const getTemplate = (key?: string | null): TemplateDef => {
  return templates.find((t) => t.key === key) || templates[0];
};
