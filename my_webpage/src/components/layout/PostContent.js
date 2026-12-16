import { formatPostDate } from '../postsData';
import { RichParagraphs } from '../richText';
import './BlogPost.css';

export function MediaItem({ item, name }) {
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
        <video className="ud-media" controls preload="metadata" poster={item.poster || undefined}>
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

function PostContent({ post, headingLevel = 1, headingRef }) {
  const Heading = `h${headingLevel}`;

  return (
    <>
      <div className="ud-meta">
        <time className="ud-date" dateTime={post.date}>
          {formatPostDate(post.date)}
        </time>
        {post.mood && <span className="ud-mood">current mood: {post.mood}</span>}
      </div>

      <Heading
        className="ud-title"
        ref={headingRef}
        tabIndex={headingRef ? -1 : undefined}
      >
        {post.title}
      </Heading>

      <MediaItem item={post.cover} name={post.title} />

      {post.body && (
        <div className="ud-body">
          <RichParagraphs text={post.body} />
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
    </>
  );
}

export default PostContent;