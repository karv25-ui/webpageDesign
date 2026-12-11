// ---- Blog posts: the single source of truth ----
// The Blog page, each full-post page (/blog/<slug>), and the homepage
// promos all read from this array. Order here doesn't matter. The site
// sorts newest first.
//
// Fields:
//   slug     unique, lowercase, words joined by dashes. It becomes the URL.
//   date     'YYYY-MM-DD' (needed for sorting)
//   title    post title
//   mood     optional ("current mood: ...")
//   tags     optional list, e.g. ['travel', 'photography']
//   body     the full post. Put a blank line between paragraphs.
//   cover    optional image or video shown on the post and as the card thumbnail
//   gallery  optional extra images/videos, shown on the full post page
//
// Media items:
//   { type: 'image', src: '/posts/photo.jpg', alt: 'Describe the photo' }
//   { type: 'video', youtubeId: 'VIDEO_ID', title: 'Describe the video',
//     poster: '/posts/thumb.jpg' }
//   { type: 'video', src: '/posts/clip.mp4', captions: '/posts/clip.vtt',
//     poster: '/posts/thumb.jpg' }
//
// Files go in the public/ folder. Paths start with /folder/ (never /public/).
// Resize photos to about 1600px on the long edge first.
const POSTS = [
  {
    slug: 'montreal-trip',
    date: '2026-11-15', // set the real date
    title: 'New trip gallery added',
    mood: 'inspired',
    tags: ['travel', 'photography'],
    body: `Write the full story of the trip here.

Start a new paragraph with a blank line.`,
    cover: {
      type: 'image',
      src: '/testingImages/IMG_3507.JPG',
      alt: 'Montreal trip photo',
    },
    gallery: [
      // { type: 'image', src: '/testingImages/IMG_3508.JPG', alt: '...' },
    ],
  },
];

export default POSTS;

export function findPost(slug) {
  return POSTS.find((p) => p.slug === slug);
}

// "2026-11-15" -> "November 15, 2026". Built from local time so the day
// doesn't shift with timezones.
export function formatPostDate(iso) {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

// The still image shown on a card, even for a video cover.
export function thumbnailFor(media) {
  if (!media) return null;
  if (media.type === 'image') return media.src || null;
  if (media.type === 'video') {
    if (media.poster) return media.poster;
    if (media.youtubeId) return `https://i.ytimg.com/vi/${media.youtubeId}/hqdefault.jpg`;
  }
  return null;
}