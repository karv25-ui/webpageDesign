import { useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import POSTS, { findPost, formatPostDate } from '../postsData';
import './BlogPost.css';

function MediaItem({ item, name }) {
  if (!item) return null;

  if (item.type === 'image' && item.src) {
    return <img src={item.src} alt={item.alt || ''} className="ud-media" loading="lazy" />;
  }

  if (item.type === 'video') {
    if (item.youtubeId) {
      return (
        <div className="ud-video-frame">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${item.youtubeId}`}
            title={item.title || `Video from ${name}`}
            allow="encrypted-media; picture-in-picture"
            allowFullScreen
            loading="lazy"
          />
        </div>
      );
    }
    if (item.src) {
      return (
        <video className="ud-media" controls preload="metadata" poster={item.poster}>
          <source src={item.src} />
          {item.captions && (
            <track kind="captions" src={item.captions} srcLang="en" label="English" default />
          )}
        </video>
      );
    }
  }

  return null;
}

function BlogPost() {
  const { slug } = useParams();
  const post = findPost(slug);
  const headingRef = useRef(null);

  // New page: start at the top, and move focus to the heading so keyboard
  // and screen-reader users land at the start of the post.
  useEffect(() => {
    window.scrollTo(0, 0);
    headingRef.current?.focus();
  }, [slug]);

  if (!post) {
    return (
      <div className="ud">
        <h1 className="ud-title" ref={headingRef} tabIndex={-1}>Post not found</h1>
        <p className="ud-note">We couldn&rsquo;t find that post.</p>
        <Link to="/blog" className="ud-back">&larr; Back to the Journal</Link>
      </div>
    );
  }

  const paragraphs = post.body ? post.body.split(/\n\s*\n/) : [];
  const more = POSTS
    .filter((p) => p.slug !== slug)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3);

  return (
    <article className="ud">
      <Link to="/blog" className="ud-back">&larr; Back to the Journal</Link>

      <div className="ud-meta">
        <time className="ud-date" dateTime={post.date}>{formatPostDate(post.date)}</time>
        {post.mood && <span className="ud-mood">current mood: {post.mood}</span>}
      </div>

      <h1 className="ud-title" ref={headingRef} tabIndex={-1}>{post.title}</h1>

      <MediaItem item={post.cover} name={post.title} />

      {paragraphs.length > 0 && (
        <div className="ud-body">
          {paragraphs.map((p, i) => (
            <p key={i}>{p.trim()}</p>
          ))}
        </div>
      )}

      {post.gallery?.length > 0 && (
        <section className="ud-gallery" aria-label="More from this post">
          {post.gallery.map((item, i) => (
            <MediaItem item={item} name={post.title} key={i} />
          ))}
        </section>
      )}

      {post.tags?.length > 0 && (
        <ul className="ud-tags">
          {post.tags.map((tag) => (
            <li key={tag}>#{tag}</li>
          ))}
        </ul>
      )}

      {more.length > 0 && (
        <nav className="ud-more" aria-label="More posts">
          <h2>More from the journal</h2>
          <ul>
            {more.map((p) => (
              <li key={p.slug}>
                <Link to={`/blog/${p.slug}`}>{p.title}</Link>
                <span>{formatPostDate(p.date)}</span>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </article>
  );
}

export default BlogPost;