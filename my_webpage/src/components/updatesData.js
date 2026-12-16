import { findPost } from './postsData';
import { stripMarkup } from './richText';

// ---- Homepage "Updates" = short promos for full blog posts ----
// Each promo points at a post in postsData.js by slug. Clicking the card
// opens that post at /blog/<slug>. Use one promo per post.
//
// Fields:
//   post    slug of the blog post this promotes (must exist in postsData.js)
//   blurb   optional teaser for the card. Leave it out and the start of
//           the post is trimmed into a teaser.
//   title   optional. Overrides the post's title on the card.
//   cover   optional. Overrides the post's cover on the card.
// The date always comes from the post, so promos sort by it.
const UPDATES = [
  {
    post: 'montreal-trip',
    blurb: 'This gallery features photos from my recent trip to Montreal, Canada!',
  },
];

function excerpt(text = '', max = 100) {
  const flat = stripMarkup(text).replace(/\s+/g, ' ').trim();
  if (flat.length <= max) return flat;
  return `${flat.slice(0, max).trimEnd()}…`;
}

// Fills in each promo from the post it points at.
export function getUpdates() {
  return UPDATES.map((u) => {
    const post = findPost(u.post);
    if (!post) {
      console.warn(`updatesData.js: no post with slug "${u.post}" in postsData.js`);
      return null;
    }
    return {
      slug: post.slug,
      to: `/blog/${post.slug}`,
      date: post.date,
      title: u.title || post.title,
      blurb: u.blurb || excerpt(post.body),
      cover: u.cover || post.cover,
    };
  }).filter(Boolean);
}