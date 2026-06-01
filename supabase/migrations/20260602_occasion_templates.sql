alter table occasions
add column if not exists template_key text not null default 'classic-story',
add column if not exists template_config jsonb not null default '{}'::jsonb;

update occasions
set template_key = 'red-dot-journey',
    template_config = coalesce(template_config, '{}'::jsonb) || jsonb_build_object(
      'heroTitle', 'Before you meet our child, enter the journey.',
      'heroSubtitle', 'A cinematic memory experience by Shilpi & Keshav. The story of a life that began as a tiny red dot.',
      'journeyLabel', 'THE JOURNEY OF RED DOT',
      'journeyTitle', 'Nine Months Inside Love',
      'journeyIntro', 'These scans were once medical reports. Today, they are the first chapters of Red Dot''s story.',
      'milestonesJson', '[{"title":"The Red Dot Appears","subtitle":"The first time Shilpi saw the red dot.","description":"A doctor pointed at a tiny red dot on a screen and suddenly, the future became real.","image":"/scans/tiny-red-dot.png"},{"title":"Heartbeat that Shifted Something in Me","subtitle":"151 beats per minute.","description":"We didn''t understand the sound. But somehow, it mattered.","image":"/scans/heartbeat-shifted-something.png"},{"title":"The Level 2 Scan","subtitle":"The first meeting.","description":"This was the day Red Dot stopped feeling abstract and became someone we were waiting to meet.","image":"/scans/level-2-scan.jpeg"},{"title":"The Worry","subtitle":"The Doppler days.","description":"For a brief moment, we were concerned. We were stupid. The heartbeat stayed strong and growth remained healthy.","image":"/scans/doppler-days.png"},{"title":"Mom Wrote a Letter to Red Dot","subtitle":"When the baby became her strength.","description":"I read the letter and it inspired me to create this experience and share with you all. Hope the love that surrounded the baby even before birth continues to grow.","image":"/scans/letters.png"}]',
      'leaveWishLabel', 'A MESSAGE FOR RED DOT',
      'leaveWishTitle', 'Leave a Wish',
      'memoryWallTitle', 'Wishes for Red Dot',
      'footerTitle', 'From Red Dot to Forever',
      'footerText', 'Thank you for being part of this journey. Your presence is now part of Red Dot''s story.',
      'creators', 'Shilpi & Keshav',
      'accentColor', '#dc2626'
    )
where slug = 'red-dot-baby-shower'
  and (template_key is null or template_key = 'classic-story' or template_key = 'milestone-letter');
