import { useEffect, useRef, useState } from 'react';
import POSTS, { formatPostDate, thumbnailFor } from '../postsData';
import './JournalComposer.css';

const BLURB_LENGTH = 100;

// Today as YYYY-MM-DD in local time (toISOString would use UTC and can be
// a day off in the evening).
function todayLocal() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function makeEmpty() {
  return {
    title: '',
    date: todayLocal(),
    mood: '',
    tags: '',
    body: '',
    coverType: 'none', // none | image | youtube | video
    coverSrc: '',
    coverAlt: '',
    youtubeId: '',
    videoTitle: '',
    videoSrc: '',
    poster: '',
    captions: '',
  };
}

// "My Montreal Trip!" -> "my-montreal-trip"
function slugify(text) {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
}

// First 100 characters of the body, on one line.
function makeBlurb(body) {
  const flat = body.replace(/\s+/g, ' ').trim();
  if (flat.length <= BLURB_LENGTH) return flat;
  return `${flat.slice(0, BLURB_LENGTH).trimEnd()}…`;
}

// Accepts a full YouTube link or a bare 11-character ID.
function parseYoutubeId(input) {
  const s = input.trim();
  const m = s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : s;
}

function buildCover(f) {
  if (f.coverType === 'image' && f.coverSrc.trim()) {
    return { type: 'image', src: f.coverSrc.trim(), alt: f.coverAlt.trim() };
  }
  if (f.coverType === 'youtube' && f.youtubeId.trim()) {
    return {
      type: 'video',
      youtubeId: parseYoutubeId(f.youtubeId),
      title: f.videoTitle.trim(),
      poster: f.poster.trim(),
    };
  }
  if (f.coverType === 'video' && f.videoSrc.trim()) {
    return {
      type: 'video',
      src: f.videoSrc.trim(),
      poster: f.poster.trim(),
      captions: f.captions.trim(),
    };
  }
  return null;
}

// Single-quoted string, matching the style of the data files.
const q = (s) =>
  `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\s*\n\s*/g, ' ')}'`;

// Template literal for the body, with backslashes, backticks and ${ escaped.
const bt = (s) =>
  '`' +
  s
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/\$\{/g, () => '\\${') +
  '`';

function buildPostSnippet(f, slug, cover) {
  const tags = f.tags
    .split(',')
    .map((t) => t.trim().replace(/^#/, ''))
    .filter(Boolean);

  const lines = ['  {'];
  lines.push(`    slug: ${q(slug)},`);
  lines.push(`    date: ${q(f.date)},`);
  lines.push(`    title: ${q(f.title.trim())},`);
  if (f.mood.trim()) lines.push(`    mood: ${q(f.mood.trim())},`);
  if (tags.length) lines.push(`    tags: [${tags.map(q).join(', ')}],`);
  lines.push(`    body: ${bt(f.body.trim())},`);
  if (cover) {
    lines.push('    cover: {');
    Object.entries(cover)
      .filter(([, v]) => v)
      .forEach(([k, v]) => lines.push(`      ${k}: ${q(v)},`));
    lines.push('    },');
  }
  lines.push('  },');
  return lines.join('\n');
}

function buildPromoSnippet(slug, blurb) {
  return ['  {', `    post: ${q(slug)},`, `    blurb: ${q(blurb)},`, '  },'].join('\n');
}

function validate(f, slug) {
  const e = {};
  if (!f.title.trim()) e.title = 'Add a title.';
  if (!f.date) e.date = 'Choose a date.';
  if (!f.body.trim()) e.body = 'Write something in the body.';

  if (!slug) {
    e.slug = 'The web address needs at least one letter or number.';
  } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    e.slug = 'Use lowercase letters, numbers, and single dashes only.';
  } else if (POSTS.some((p) => p.slug === slug)) {
    e.slug = 'A post with this web address already exists. Change it.';
  }

  if (f.coverType === 'image') {
    if (!f.coverSrc.trim()) e.coverSrc = 'Add the image path.';
    if (!f.coverAlt.trim()) e.coverAlt = 'Describe the photo for screen readers.';
  }
  if (f.coverType === 'youtube' && !f.youtubeId.trim()) {
    e.youtubeId = 'Paste the YouTube link or ID.';
  }
  if (f.coverType === 'video' && !f.videoSrc.trim()) {
    e.videoSrc = 'Add the video file path.';
  }
  return e;
}

const aria = (id, hasHint, error) => ({
  'aria-invalid': !!error,
  'aria-describedby':
    [hasHint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined,
});

function Field({ id, label, hint, error, children }) {
  return (
    <div className="composer-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && (
        <span id={`${id}-hint`} className="composer-hint">
          {hint}
        </span>
      )}
      {error && (
        <span id={`${id}-error`} className="composer-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

function SnippetBlock({ step, title, where, code }) {
  const [status, setStatus] = useState('idle'); // idle | copied | failed

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
    setTimeout(() => setStatus('idle'), 2500);
  };

  return (
    <div className="composer-snippet">
      <div className="composer-snippet-head">
        <h3>{step}. {title}</h3>
        <button type="button" className="jc-btn jc-btn--solid jc-btn--small" onClick={copy}>
          {status === 'copied' ? 'Copied!' : status === 'failed' ? 'Copy failed, select manually' : 'Copy'}
        </button>
      </div>
      <p className="composer-hint">{where}</p>
      <pre className="composer-pre"><code>{code}</code></pre>
      <span className="composer-sr-only" aria-live="polite">
        {status === 'copied' ? 'Copied to clipboard' : ''}
      </span>
    </div>
  );
}

// ---- "Add to Updates?" prompt ----
function PromptDialog({ cover, date, title, blurb, onBlurbChange, onYes, onNo, onClose }) {
  const dialogRef = useRef(null);
  const [thumbBroken, setThumbBroken] = useState(false);
  const thumb = thumbnailFor(cover);

  useEffect(() => {
    setThumbBroken(false);
  }, [thumb]);

  useEffect(() => {
    dialogRef.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  // Escape closes (back to editing). Tab stays inside the dialog.
  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose();
      return;
    }
    if (e.key !== 'Tab') return;
    const nodes = dialogRef.current.querySelectorAll('button, textarea');
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === dialogRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="jc-overlay" role="presentation">
      <div
        className="jc-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="jc-prompt-title"
        tabIndex={-1}
        ref={dialogRef}
        onKeyDown={handleKeyDown}
      >
        <h2 id="jc-prompt-title">Add this post to the Updates section?</h2>
        <p className="composer-hint">
          This is the card that would appear on the homepage. It links to the full post.
        </p>

        <div className="jc-preview">
          {thumb && !thumbBroken && (
            <img src={thumb} alt="" className="jc-preview-img" onError={() => setThumbBroken(true)} />
          )}
          <div className="jc-preview-body">
            <p className="jc-preview-date">{formatPostDate(date)}</p>
            <p className="jc-preview-title">{title.trim()}</p>
            <p className="jc-preview-blurb">{blurb}</p>
          </div>
        </div>

        {thumb && thumbBroken && (
          <p className="composer-error" role="alert">
            The thumbnail wasn&rsquo;t found at that path. Check the spelling, and that the file is in
            the public folder.
          </p>
        )}
        {!thumb && (
          <p className="composer-hint">
            This post has no thumbnail image, so the card will show text only.
          </p>
        )}

        <div className="composer-field">
          <label htmlFor="jc-blurb">Blurb (first 100 characters of the post, edit if you like)</label>
          <textarea
            id="jc-blurb"
            rows={2}
            value={blurb}
            onChange={(e) => onBlurbChange(e.target.value)}
          />
        </div>

        <div className="jc-dialog-actions">
          <button type="button" className="jc-btn jc-btn--ghost" onClick={onClose}>
            Keep editing
          </button>
          <button type="button" className="jc-btn jc-btn--ghost" onClick={onNo}>
            No, just the post
          </button>
          <button type="button" className="jc-btn jc-btn--solid" onClick={onYes}>
            Yes, add it
          </button>
        </div>
      </div>
    </div>
  );
}

function JournalComposer() {
  const [f, setF] = useState(makeEmpty);
  const [slugInput, setSlugInput] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [errors, setErrors] = useState({});
  const [stage, setStage] = useState('write'); // write | result
  const [promptOpen, setPromptOpen] = useState(false);
  const [blurb, setBlurb] = useState('');
  const [addToUpdates, setAddToUpdates] = useState(false);
  const finishRef = useRef(null);
  const resultHeadingRef = useRef(null);

  // The web address follows the title until you edit it yourself.
  const slug = slugEdited ? slugInput : slugify(f.title);
  const cover = buildCover(f);

  useEffect(() => {
    if (stage === 'result') resultHeadingRef.current?.focus();
  }, [stage]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setF((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const next = validate(f, slug);
    setErrors(next);
    if (Object.keys(next).length > 0) {
      setTimeout(() => {
        document.querySelector('.composer-form [aria-invalid="true"]')?.focus();
      }, 0);
      return;
    }
    setBlurb(makeBlurb(f.body));
    setPromptOpen(true);
  };

  const closePrompt = () => {
    setPromptOpen(false);
    requestAnimationFrame(() => finishRef.current?.focus());
  };

  const choose = (yes) => {
    setAddToUpdates(yes);
    setPromptOpen(false);
    setStage('result');
  };

  const startOver = () => {
    setF(makeEmpty());
    setSlugInput('');
    setSlugEdited(false);
    setErrors({});
    setBlurb('');
    setAddToUpdates(false);
    setStage('write');
  };

  return (
    <div className="composer">
      <section className="composer-intro">
        <p className="composer-eyebrow">Journal Composer</p>
        <h1 className="composer-title">Write a Post</h1>
        <p className="composer-subtitle">
          Write your post here. When you finish, it asks whether to add the post to the homepage
          Updates, then gives you ready-to-paste snippets.
        </p>
        <p className="composer-note">
          This page can&rsquo;t save to the site by itself yet, since that needs the live admin we&rsquo;re
          saving for last. For now it writes the code for you. You paste each snippet into its file.
        </p>
      </section>

      {stage === 'write' && (
        <form className="composer-form" onSubmit={handleSubmit} noValidate>
          <Field id="c-title" label="Title" error={errors.title}>
            <input
              id="c-title"
              name="title"
              type="text"
              value={f.title}
              onChange={handleChange}
              {...aria('c-title', false, errors.title)}
            />
          </Field>

          <div className="composer-row">
            <Field id="c-date" label="Date" error={errors.date}>
              <input
                id="c-date"
                name="date"
                type="date"
                value={f.date}
                onChange={handleChange}
                {...aria('c-date', false, errors.date)}
              />
            </Field>
            <Field id="c-mood" label="Current mood (optional)">
              <input id="c-mood" name="mood" type="text" value={f.mood} onChange={handleChange} />
            </Field>
          </div>

          <Field id="c-tags" label="Tags, comma-separated (optional)">
            <input
              id="c-tags"
              name="tags"
              type="text"
              placeholder="travel, photography"
              value={f.tags}
              onChange={handleChange}
            />
          </Field>

          <Field id="c-body" label="Body: leave a blank line between paragraphs" error={errors.body}>
            <textarea
              id="c-body"
              name="body"
              rows={10}
              value={f.body}
              onChange={handleChange}
              {...aria('c-body', false, errors.body)}
            />
          </Field>

          <Field
            id="c-coverType"
            label="Cover (optional)"
            hint="Shown at the top of the post and as the thumbnail on the homepage card."
          >
            <select id="c-coverType" name="coverType" value={f.coverType} onChange={handleChange}>
              <option value="none">No cover</option>
              <option value="image">Image</option>
              <option value="youtube">YouTube video</option>
              <option value="video">Video file</option>
            </select>
          </Field>

          {f.coverType === 'image' && (
            <>
              <Field
                id="c-coverSrc"
                label="Image path"
                hint="Starts with /, like /testingImages/photo.jpg. The file goes in the public folder."
                error={errors.coverSrc}
              >
                <input
                  id="c-coverSrc"
                  name="coverSrc"
                  type="text"
                  value={f.coverSrc}
                  onChange={handleChange}
                  {...aria('c-coverSrc', true, errors.coverSrc)}
                />
              </Field>
              <Field
                id="c-coverAlt"
                label="Photo description (for screen readers)"
                error={errors.coverAlt}
              >
                <input
                  id="c-coverAlt"
                  name="coverAlt"
                  type="text"
                  value={f.coverAlt}
                  onChange={handleChange}
                  {...aria('c-coverAlt', false, errors.coverAlt)}
                />
              </Field>
            </>
          )}

          {f.coverType === 'youtube' && (
            <>
              <Field
                id="c-youtubeId"
                label="YouTube link or ID"
                hint="Paste the full link or just the 11-character ID."
                error={errors.youtubeId}
              >
                <input
                  id="c-youtubeId"
                  name="youtubeId"
                  type="text"
                  value={f.youtubeId}
                  onChange={handleChange}
                  {...aria('c-youtubeId', true, errors.youtubeId)}
                />
              </Field>
              <Field id="c-videoTitle" label="Video description (for screen readers, optional)">
                <input
                  id="c-videoTitle"
                  name="videoTitle"
                  type="text"
                  value={f.videoTitle}
                  onChange={handleChange}
                />
              </Field>
              <Field
                id="c-poster"
                label="Thumbnail path (optional)"
                hint="Leave empty to use YouTube's own thumbnail."
              >
                <input
                  id="c-poster"
                  name="poster"
                  type="text"
                  value={f.poster}
                  onChange={handleChange}
                  aria-describedby="c-poster-hint"
                />
              </Field>
            </>
          )}

          {f.coverType === 'video' && (
            <>
              <Field
                id="c-videoSrc"
                label="Video file path"
                hint="Starts with /. The file goes in the public folder."
                error={errors.videoSrc}
              >
                <input
                  id="c-videoSrc"
                  name="videoSrc"
                  type="text"
                  value={f.videoSrc}
                  onChange={handleChange}
                  {...aria('c-videoSrc', true, errors.videoSrc)}
                />
              </Field>
              <Field
                id="c-poster"
                label="Thumbnail path"
                hint="Needed if you want a thumbnail on the homepage card."
              >
                <input
                  id="c-poster"
                  name="poster"
                  type="text"
                  value={f.poster}
                  onChange={handleChange}
                  aria-describedby="c-poster-hint"
                />
              </Field>
              <Field id="c-captions" label="Captions file path, .vtt (optional)">
                <input
                  id="c-captions"
                  name="captions"
                  type="text"
                  value={f.captions}
                  onChange={handleChange}
                />
              </Field>
            </>
          )}

          <Field
            id="c-slug"
            label="Web address"
            hint="Made from the title. Change it only if you want something shorter."
            error={errors.slug}
          >
            <div className="composer-slug">
              <span aria-hidden="true">/blog/</span>
              <input
                id="c-slug"
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugEdited(true);
                  setSlugInput(e.target.value.toLowerCase());
                }}
                {...aria('c-slug', true, errors.slug)}
              />
            </div>
          </Field>

          <button type="submit" className="jc-btn jc-btn--solid composer-finish" ref={finishRef}>
            Finish post
          </button>
        </form>
      )}

      {stage === 'result' && (
        <section className="composer-result">
          <h2 className="composer-result-title" ref={resultHeadingRef} tabIndex={-1}>
            Your post is ready
          </h2>
          <p className="composer-subtitle">
            {addToUpdates
              ? 'Paste both snippets and save the files. The post and its homepage card appear together.'
              : 'Paste the snippet and save the file. The post appears on the Blog page, with no homepage card.'}{' '}
            Any image or video files you used need to be in the <code>public</code> folder at the
            paths you entered.
          </p>

          <SnippetBlock
            step={1}
            title="The post"
            where="Open src/components/postsData.js and paste this inside the POSTS array, after the last entry."
            code={buildPostSnippet(f, slug, cover)}
          />

          {addToUpdates && (
            <SnippetBlock
              step={2}
              title="The homepage card"
              where="Open src/components/updatesData.js and paste this inside the UPDATES array, after the last entry."
              code={buildPromoSnippet(slug, blurb)}
            />
          )}

          <div className="composer-result-actions">
            <button type="button" className="jc-btn jc-btn--ghost" onClick={() => setStage('write')}>
              Edit this post
            </button>
            <button type="button" className="jc-btn jc-btn--solid" onClick={startOver}>
              Write another post
            </button>
          </div>
        </section>
      )}

      {promptOpen && (
        <PromptDialog
          cover={cover}
          date={f.date}
          title={f.title}
          blurb={blurb}
          onBlurbChange={setBlurb}
          onYes={() => choose(true)}
          onNo={() => choose(false)}
          onClose={closePrompt}
        />
      )}
    </div>
  );
}

export default JournalComposer;

/*
* I want to be able to tie in the JournalComposer to the updates. Make it so that every blog post that I write can be added to the update section.
* I want a prompt to show up after each blog post is written to ask if I want to add it to the updates section. If I say yes, then it should automatically add it to the updates section with the card, link to the card, thumbnail, date, title, and a blurb. The blurb should be the first 100 characters of the blog post body. If I say no, then it should not add it to the updates section.
* I want this process to be seamless and effotless. I want to be able to do this without having to manually enter lines of code in the backend. I want to be able to do this in the website/app itself.
/*
* I want to be able to upload a gallery of photos and videos to the blog post. 
* I want to be able to add captions to each photo and video. 
* I want to be able to add a cover image or video to the blog post. 
* I want to be able to add a YouTube video to the blog post. 
* I want to be able to add a video file to the blog post. 
* I want to be able to add a thumbnail image for the cover image or video. 
* I want to be able to add a thumbnail image for the YouTube video. 
* I want to be able to add a thumbnail image for the video file.
*/