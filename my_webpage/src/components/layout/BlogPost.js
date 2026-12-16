import { useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import POSTS, { findPost, formatPostDate } from '../postsData';
import PostContent from './PostContent';
import './BlogPost.css';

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

  const more = POSTS
    .filter((p) => p.slug !== slug)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3);

  return (
    <article className="ud">
      <Link to="/blog" className="ud-back">&larr; Back to the Journal</Link>

      <PostContent post={post} headingRef={headingRef} />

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