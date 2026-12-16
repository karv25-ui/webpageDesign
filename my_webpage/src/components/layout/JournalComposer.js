import { useEffect, useMemo, useRef, useState } from 'react';
import POSTS, { formatPostDate, thumbnailFor } from '../postsData';
import { getUpdates } from '../updatesData';
import { isSafeUrl, stripMarkup } from '../richText';
import { processImage, downloadBlob, formatBytes, extOf } from '../imageTools';
import PostContent from './PostContent';
import './JournalComposer.css';

const BLURB_LENGTH = 100;
const MEDIA_DIR = '/posts'; // picked files are meant to live in public/posts/
const DRAFT_KEY = 'km-composer-draft';
const BIG_VIDEO_BYTES = 25 * 1024 * 1024;
const MAX_VIDEO_BYTES = 95 * 1024 * 1024; // GitHub rejects files over 100 MB

const SORTED_POSTS = [...POSTS].sort((a, b) => b.date.localeCompare(a.date));

// ---------- helpers ----------

// Today as YYYY-MM-DD in local time (toISOString would use UTC and can be
// a day off in the evening).
function todayLocal() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

const uid = () => Math.random().toString(36).slice(2, 10);

// kind: 'image' | 'youtube' | 'video'
function newMedia(kind) {
  return { id: uid(), kind, path: '', desc: '', youtubeId: '', poster: '', captions: '', fileName: '' };
}

const normalizeMedia = (m) =>
  m && typeof m === 'object' ? { ...newMedia(m.kind || 'image'), ...m } : null;

function makeEmpty() {
  return { title: '', date: todayLocal(), mood: '', tags: '', body: '', cover: null, gallery: [] };
}

const isBlank = (f) =>
  !f.title.trim() &&
  !f.body.trim() &&
  !f.mood.trim() &&
  !f.tags.trim() &&
  !f.cover &&
  f.gallery.length === 0;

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

// First 100 characters of the body, plain text, on one line.
function makeBlurb(body) {
  const flat = stripMarkup(body).replace(/\s+/g, ' ').trim();
  if (flat.length <= BLURB_LENGTH) return flat;
  return `${flat.slice(0, BLURB_LENGTH).trimEnd()}…`;
}

const parseTags = (s) =>
  s
    .split(',')
    .map((t) => t.trim().replace(/^#/, ''))
    .filter(Boolean);

// Accepts a full YouTube link or a bare 11-character ID.
function parseYoutubeId(input) {
  const s = input.trim();
  const m = s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : s;
}
const isYoutubeId = (s) => /^[A-Za-z0-9_-]{11}$/.test(s);

function pathProblem(p) {
  const s = p.trim();
  if (s.startsWith('/public/')) return 'Leave out "/public". Use a path like /posts/photo.jpg.';
  if (!/^\/[A-Za-z0-9._\-/]+$/.test(s)) {
    return 'Use a path like /posts/photo.jpg (letters, numbers, dashes, dots, no spaces).';
  }
  return '';
}

const baseName = (name) => name.replace(/\.[^.]+$/, '');

function uniqueName(base, ext, taken) {
  let name = `${base}.${ext}`;
  let i = 2;
  while (taken.has(name)) {
    name = `${base}-${i}.${ext}`;
    i += 1;
  }
  return name;
}

// Form media -> the data-file shape. With forPreview, files you picked
// during this session are shown from your computer instead of their path.
function toMedia(m, local, forPreview) {
  if (!m) return null;
  const mainUrl = forPreview ? local[`${m.id}:main`]?.previewUrl : '';
  const posterUrl = forPreview ? local[`${m.id}:poster`]?.previewUrl : '';
  const poster = posterUrl || m.poster.trim();

  if (m.kind === 'image') {
    const src = mainUrl || m.path.trim();
    return src ? { type: 'image', src, alt: m.desc.trim() } : null;
  }
  if (m.kind === 'youtube') {
    const id = parseYoutubeId(m.youtubeId);
    return isYoutubeId(id) ? { type: 'video', youtubeId: id, title: m.desc.trim(), poster } : null;
  }
  const src = mainUrl || m.path.trim();
  return src ? { type: 'video', src, poster, captions: m.captions.trim() } : null;
}

function fromMedia(media) {
  if (!media) return null;
  if (media.type === 'image') {
    return { ...newMedia('image'), path: media.src || '', desc: media.alt || '' };
  }
  if (media.youtubeId) {
    return {
      ...newMedia('youtube'),
      youtubeId: media.youtubeId,
      desc: media.title || '',
      poster: media.poster || '',
    };
  }
  return {
    ...newMedia('video'),
    path: media.src || '',
    poster: media.poster || '',
    captions: media.captions || '',
  };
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

const mediaLiteral = (media) =>
  `{ ${Object.entries(media)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}: ${q(v)}`)
    .join(', ')} }`;

function buildPostSnippet(f, slug, cover, gallery) {
  const tags = parseTags(f.tags);
  const lines = ['  {'];
  lines.push(`    slug: ${q(slug)},`);
  lines.push(`    date: ${q(f.date)},`);
  lines.push(`    title: ${q(f.title.trim())},`);
  if (f.mood.trim()) lines.push(`    mood: ${q(f.mood.trim())},`);
  if (tags.length) lines.push(`    tags: [${tags.map(q).join(', ')}],`);
  lines.push(`    body: ${bt(f.body.trim())},`);
  if (cover) lines.push(`    cover: ${mediaLiteral(cover)},`);
  if (gallery.length) {
    lines.push('    gallery: [');
    gallery.forEach((g) => lines.push(`      ${mediaLiteral(g)},`));
    lines.push('    ],');
  }
  lines.push('  },');
  return lines.join('\n');
}

function buildPromoSnippet(slug, blurb) {
  return ['  {', `    post: ${q(slug)},`, `    blurb: ${q(blurb)},`, '  },'].join('\n');
}

function validateMedia(m, e) {
  const k = (field) => `m:${m.id}:${field}`;
  if (m.kind === 'image') {
    if (!m.path.trim()) e[k('path')] = 'Choose a photo, or type its path.';
    else if (pathProblem(m.path)) e[k('path')] = pathProblem(m.path);
    if (!m.desc.trim()) e[k('desc')] = 'Describe the photo for screen readers.';
  } else if (m.kind === 'youtube') {
    if (!isYoutubeId(parseYoutubeId(m.youtubeId))) {
      e[k('youtubeId')] = 'Paste a YouTube link or the 11-character video ID.';
    }
  } else if (!m.path.trim()) {
    e[k('path')] = 'Choose a video file, or type its path.';
  } else if (pathProblem(m.path)) {
    e[k('path')] = pathProblem(m.path);
  }
  if (m.kind !== 'image') {
    if (m.poster.trim() && pathProblem(m.poster)) e[k('poster')] = pathProblem(m.poster);
    if (m.captions.trim() && pathProblem(m.captions)) e[k('captions')] = pathProblem(m.captions);
  }
}

function validate(f, slug, editingSlug) {
  const e = {};
  if (!f.title.trim()) e.title = 'Add a title.';
  if (!f.date) e.date = 'Choose a date.';
  if (!f.body.trim()) e.body = 'Write something in the body.';

  if (!slug) {
    e.slug = 'The web address needs at least one letter or number.';
  } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    e.slug = 'Use lowercase letters, numbers, and single dashes only.';
  } else if (slug !== editingSlug && POSTS.some((p) => p.slug === slug)) {
    e.slug = 'A post with this web address already exists. Change it.';
  }

  [f.cover, ...f.gallery].filter(Boolean).forEach((m) => validateMedia(m, e));
  return e;
}

// Files picked this session that still need to be saved into public/.
function collectFiles(f, local) {
  const out = [];
  [f.cover, ...f.gallery].filter(Boolean).forEach((m) => {
    [['main', m.path], ['poster', m.poster]].forEach(([slot, path]) => {
      if (slot === 'main' && m.kind === 'youtube') return;
      if (slot === 'poster' && m.kind === 'image') return;
      const entry = local[`${m.id}:${slot}`];
      if (!entry || entry.status !== 'ready') return;
      const clean = (path || '').trim();
      const ok = clean && !pathProblem(clean);
      const dir = ok ? clean.slice(0, clean.lastIndexOf('/')) : MEDIA_DIR;
      const name = ok ? clean.slice(clean.lastIndexOf('/') + 1) : entry.filename;
      out.push({ key: `${m.id}:${slot}`, blob: entry.blob, name, dir, bytes: entry.blob.size });
    });
  });
  return out;
}

function readDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || typeof d !== 'object' || !d.f) return null;
    const merged = {
      ...makeEmpty(),
      ...d.f,
      cover: normalizeMedia(d.f.cover),
      gallery: Array.isArray(d.f.gallery) ? d.f.gallery.map(normalizeMedia).filter(Boolean) : [],
    };
    if (isBlank(merged)) return null;
    return {
      f: merged,
      slugInput: d.slugInput || '',
      slugEdited: !!d.slugEdited,
      editingSlug: POSTS.some((p) => p.slug === d.editingSlug) ? d.editingSlug : null,
      savedAt: d.savedAt || 0,
    };
  } catch {
    return null;
  }
}

const aria = (id, hasHint, error) => ({
  'aria-invalid': !!error,
  'aria-describedby':
    [hasHint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined,
});

// ---------- small components ----------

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

// Body textarea with a bold / italic / link toolbar.
function BodyField({ value, onChange, error }) {
  const taRef = useRef(null);
  const urlRef = useRef(null);
  const sel = useRef({ start: 0, end: 0 });
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkError, setLinkError] = useState('');

  const restore = (start, end) =>
    requestAnimationFrame(() => {
      taRef.current?.focus();
      taRef.current?.setSelectionRange(start, end);
    });

  const wrap = (marker) => {
    const el = taRef.current;
    const s = el.selectionStart;
    const e = el.selectionEnd;
    const text = value.slice(s, e) || 'text';
    onChange(value.slice(0, s) + marker + text + marker + value.slice(e));
    restore(s + marker.length, s + marker.length + text.length);
  };

  const openLink = () => {
    const el = taRef.current;
    sel.current = { start: el.selectionStart, end: el.selectionEnd };
    setLinkUrl('https://');
    setLinkError('');
    setLinkOpen(true);
    requestAnimationFrame(() => urlRef.current?.focus());
  };

  const closeLink = () => {
    setLinkOpen(false);
    restore(sel.current.start, sel.current.end);
  };

  const insertLink = () => {
    const url = linkUrl.trim();
    if (url === 'https://' || !isSafeUrl(url) || /[\s)]/.test(url)) {
      setLinkError('Enter a link that starts with https://, http://, mailto: or /, with no spaces or ")".');
      return;
    }
    const { start, end } = sel.current;
    const label = (value.slice(start, end) || url).replace(/[[\]]/g, '');
    const md = `[${label}](${url})`;
    onChange(value.slice(0, start) + md + value.slice(end));
    setLinkOpen(false);
    restore(start + md.length, start + md.length);
  };

  const handleKeyDown = (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === 'b') {
      e.preventDefault();
      wrap('**');
    } else if (key === 'i') {
      e.preventDefault();
      wrap('*');
    } else if (key === 'k') {
      e.preventDefault();
      openLink();
    }
  };

  // mousedown is cancelled so the textarea keeps its selection.
  const keepSelection = (e) => e.preventDefault();

  return (
    <div className="composer-field">
      <label htmlFor="c-body">Body</label>

      <div className="jc-toolbar" role="toolbar" aria-label="Text formatting">
        <button
          type="button"
          onMouseDown={keepSelection}
          onClick={() => wrap('**')}
          aria-label="Bold (Ctrl or Cmd + B)"
          title="Bold (Ctrl/Cmd + B)"
        >
          <strong>B</strong>
        </button>
        <button
          type="button"
          onMouseDown={keepSelection}
          onClick={() => wrap('*')}
          aria-label="Italic (Ctrl or Cmd + I)"
          title="Italic (Ctrl/Cmd + I)"
        >
          <em>I</em>
        </button>
        <button
          type="button"
          onMouseDown={keepSelection}
          onClick={openLink}
          aria-label="Add link (Ctrl or Cmd + K)"
          title="Add link (Ctrl/Cmd + K)"
        >
          Link
        </button>
      </div>

      {linkOpen && (
        <div className="jc-linkrow">
          <label htmlFor="c-link-url">Link address</label>
          <input
            id="c-link-url"
            ref={urlRef}
            type="text"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                insertLink();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                closeLink();
              }
            }}
            aria-invalid={!!linkError}
            aria-describedby={linkError ? 'c-link-error' : undefined}
          />
          <button type="button" className="jc-btn jc-btn--solid jc-btn--small" onClick={insertLink}>
            Add link
          </button>
          <button type="button" className="jc-btn jc-btn--ghost jc-btn--small" onClick={closeLink}>
            Cancel
          </button>
          {linkError && (
            <span id="c-link-error" className="composer-error" role="alert">
              {linkError}
            </span>
          )}
        </div>
      )}

      <textarea
        id="c-body"
        ref={taRef}
        rows={12}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        {...aria('c-body', true, error)}
      />
      <span id="c-body-hint" className="composer-hint">
        Leave a blank line between paragraphs. Formatting: **bold**, *italic*, [link text](https://example.com).
        Select text first, then use the buttons above.
      </span>
      {error && (
        <span id="c-body-error" className="composer-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

function ThumbPreview({ src }) {
  const [broken, setBroken] = useState(false);
  if (broken) {
    return (
      <p className="composer-hint">
        Nothing found at this path yet. Put the file in the public folder, or choose it again.
      </p>
    );
  }
  return <img src={src} alt="" className="jc-thumb" onError={() => setBroken(true)} />;
}

function MediaEditor({ item, heading, controls, local, errors, onChange, onPick }) {
  const id = `m-${item.id}`;
  const main = local[`${item.id}:main`];
  const poster = local[`${item.id}:poster`];
  const err = (field) => errors[`m:${item.id}:${field}`];
  const set = (field) => (e) => onChange({ [field]: e.target.value });
  const isImage = item.kind === 'image';
  const isYoutube = item.kind === 'youtube';
  const imageSrc = main?.previewUrl || item.path.trim();
  const posterSrc = poster?.previewUrl || item.poster.trim();

  const pick = (slot) => (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) onPick(item, slot, file);
  };

  const status = (entry) =>
    entry && (
      <span
        className={`jc-file-msg ${entry.status === 'error' ? 'jc-file-msg--error' : ''}`}
        role={entry.status === 'error' ? 'alert' : 'status'}
      >
        {entry.message}
      </span>
    );

  return (
    <fieldset className="jc-media">
      <legend>{heading}</legend>
      {controls && <div className="jc-media-controls">{controls}</div>}

      {isYoutube ? (
        <>
          <Field
            id={`${id}-yt`}
            label="YouTube link or ID"
            hint="Paste the full link or the 11-character ID."
            error={err('youtubeId')}
          >
            <input
              id={`${id}-yt`}
              type="text"
              value={item.youtubeId}
              onChange={set('youtubeId')}
              {...aria(`${id}-yt`, true, err('youtubeId'))}
            />
          </Field>
          <Field id={`${id}-desc`} label="Video description (for screen readers, optional)">
            <input id={`${id}-desc`} type="text" value={item.desc} onChange={set('desc')} />
          </Field>
        </>
      ) : (
        <>
          <div className="jc-file-row">
            <label className="jc-btn jc-btn--ghost jc-file">
              {isImage ? 'Choose photo' : 'Choose video file'}
              <input
                type="file"
                accept={isImage ? 'image/*' : 'video/*'}
                className="composer-sr-only"
                onChange={pick('main')}
              />
            </label>
            {status(main)}
          </div>
          {!main && item.fileName && (
            <p className="composer-hint">
              You picked <code>{item.fileName}</code> in an earlier session. If it's already in the
              public folder you're set. Otherwise choose it again.
            </p>
          )}

          <Field
            id={`${id}-path`}
            label={isImage ? 'Image path' : 'Video file path'}
            hint="Filled in when you choose a file. Starts with /, like /posts/photo.jpg"
            error={err('path')}
          >
            <input
              id={`${id}-path`}
              type="text"
              value={item.path}
              onChange={set('path')}
              {...aria(`${id}-path`, true, err('path'))}
            />
          </Field>

          {isImage ? (
            <>
              <Field
                id={`${id}-desc`}
                label="Photo description (for screen readers)"
                error={err('desc')}
              >
                <input
                  id={`${id}-desc`}
                  type="text"
                  value={item.desc}
                  onChange={set('desc')}
                  {...aria(`${id}-desc`, false, err('desc'))}
                />
              </Field>
              {imageSrc && <ThumbPreview key={imageSrc} src={imageSrc} />}
            </>
          ) : (
            <Field
              id={`${id}-captions`}
              label="Captions file path, .vtt (optional)"
              error={err('captions')}
            >
              <input
                id={`${id}-captions`}
                type="text"
                value={item.captions}
                onChange={set('captions')}
                {...aria(`${id}-captions`, false, err('captions'))}
              />
            </Field>
          )}
        </>
      )}

      {!isImage && (
        <>
          <div className="jc-file-row">
            <label className="jc-btn jc-btn--ghost jc-file">
              Choose thumbnail
              <input
                type="file"
                accept="image/*"
                className="composer-sr-only"
                onChange={pick('poster')}
              />
            </label>
            {status(poster)}
          </div>
          <Field
            id={`${id}-poster`}
            label="Thumbnail path (optional)"
            hint={
              isYoutube
                ? "Leave empty to use YouTube's own thumbnail."
                : 'Needed if you want a thumbnail on the homepage card.'
            }
            error={err('poster')}
          >
            <input
              id={`${id}-poster`}
              type="text"
              value={item.poster}
              onChange={set('poster')}
              {...aria(`${id}-poster`, true, err('poster'))}
            />
          </Field>
          {posterSrc && <ThumbPreview key={posterSrc} src={posterSrc} />}
        </>
      )}
    </fieldset>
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

function FilesTray({ step, files, onDownload }) {
  const downloadAll = () => files.forEach((file, i) => setTimeout(() => onDownload(file), i * 400));

  return (
    <div className="composer-snippet">
      <div className="composer-snippet-head">
        <h3>{step}. Your photos and videos</h3>
        {files.length > 1 && (
          <button type="button" className="jc-btn jc-btn--solid jc-btn--small" onClick={downloadAll}>
            Download all
          </button>
        )}
      </div>
      <p className="composer-hint">
        Download each file and put it at the location shown. In Codespaces, create the folder if
        needed (right-click <code>public</code>, then New Folder), then drag the files onto it in the
        Explorer, or right-click the folder and choose Upload. These files only exist in this tab,
        so download them before you close it.
      </p>
      <ul className="jc-files">
        {files.map((file) => (
          <li key={file.key}>
            <div>
              <strong>{file.name}</strong> <span>({formatBytes(file.bytes)})</span>
              <div className="jc-files-target">
                &rarr; <code>public{file.dir}/{file.name}</code>
              </div>
            </div>
            <button
              type="button"
              className="jc-btn jc-btn--ghost jc-btn--small"
              onClick={() => onDownload(file)}
              aria-label={`Download ${file.name}`}
            >
              Download
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- "Add to Updates?" prompt ----------
function PromptDialog({
  cover, date, title, blurb, hadPromo, onBlurbChange, onResetBlurb, onYes, onNo, onClose,
}) {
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
        <h2 id="jc-prompt-title">
          {hadPromo ? 'Update this post’s homepage card?' : 'Add this post to the Updates section?'}
        </h2>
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
          <label htmlFor="jc-blurb">Blurb (edit if you like)</label>
          <textarea
            id="jc-blurb"
            rows={2}
            value={blurb}
            onChange={(e) => onBlurbChange(e.target.value)}
          />
          <button type="button" className="jc-textbtn" onClick={onResetBlurb}>
            Use the first {BLURB_LENGTH} characters of the post
          </button>
        </div>

        <div className="jc-dialog-actions">
          <button type="button" className="jc-btn jc-btn--ghost" onClick={onClose}>
            Keep editing
          </button>
          <button type="button" className="jc-btn jc-btn--ghost" onClick={onNo}>
            No, just the post
          </button>
          <button type="button" className="jc-btn jc-btn--solid" onClick={onYes}>
            {hadPromo ? 'Yes, update it' : 'Yes, add it'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------- the Composer ----------
function JournalComposer() {
  const [f, setF] = useState(makeEmpty);
  const [slugInput, setSlugInput] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [editingSlug, setEditingSlug] = useState(null);
  const [errors, setErrors] = useState({});
  const [stage, setStage] = useState('write'); // write | result
  const [promptOpen, setPromptOpen] = useState(false);
  const [blurb, setBlurb] = useState('');
  const [addToUpdates, setAddToUpdates] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const [local, setLocal] = useState({});
  const [draftOffer, setDraftOffer] = useState(readDraft);
  const [draftStatus, setDraftStatus] = useState('');
  const finishRef = useRef(null);
  const resultHeadingRef = useRef(null);
  const localRef = useRef(local);
  localRef.current = local;

  // The web address follows the title until you edit it yourself.
  // While editing an existing post it stays fixed so links keep working.
  const slug = editingSlug || (slugEdited ? slugInput : slugify(f.title));

  const previewPost = useMemo(
    () => ({
      title: f.title.trim() || 'Untitled post',
      date: f.date,
      mood: f.mood.trim(),
      tags: parseTags(f.tags),
      body: f.body,
      cover: toMedia(f.cover, local, true),
      gallery: f.gallery.map((g) => toMedia(g, local, true)).filter(Boolean),
    }),
    [f, local]
  );

  // ---- local file store (files picked this session, held in memory) ----
  const revokeKey = (key) => {
    const old = localRef.current[key];
    if (old?.previewUrl) URL.revokeObjectURL(old.previewUrl);
  };

  const putLocal = (key, entry) => {
    revokeKey(key);
    setLocal((prev) => ({ ...prev, [key]: entry }));
  };

  const dropLocalFor = (id) => {
    [`${id}:main`, `${id}:poster`].forEach(revokeKey);
    setLocal((prev) => {
      const next = { ...prev };
      delete next[`${id}:main`];
      delete next[`${id}:poster`];
      return next;
    });
  };

  const clearLocal = () => {
    Object.keys(localRef.current).forEach(revokeKey);
    setLocal({});
  };

  useEffect(
    () => () => {
      Object.values(localRef.current).forEach((l) => l.previewUrl && URL.revokeObjectURL(l.previewUrl));
    },
    []
  );

  // Warn before leaving if picked files haven't been downloaded yet.
  useEffect(() => {
    const pending = Object.values(local).some((l) => l.status === 'ready' && !l.downloaded);
    if (!pending) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [local]);

  // ---- draft autosave ----
  useEffect(() => {
    if (stage !== 'write' || draftOffer || isBlank(f)) return undefined;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({ f, slugInput, slugEdited, editingSlug, savedAt: Date.now() })
        );
        setDraftStatus(
          `Draft saved in this browser at ${new Date().toLocaleTimeString([], {
            hour: 'numeric',
            minute: '2-digit',
          })}.`
        );
      } catch {
        setDraftStatus("Couldn't save a draft in this browser.");
      }
    }, 600);
    return () => clearTimeout(t);
  }, [f, slugInput, slugEdited, editingSlug, stage, draftOffer]);

  useEffect(() => {
    if (stage === 'result') resultHeadingRef.current?.focus();
  }, [stage]);

  // ---- form updates ----
  const handleChange = (e) => {
    const { name, value } = e.target;
    setF((prev) => ({ ...prev, [name]: value }));
  };

  const updateMedia = (id, patch) =>
    setF((prev) =>
      prev.cover?.id === id
        ? { ...prev, cover: { ...prev.cover, ...patch } }
        : { ...prev, gallery: prev.gallery.map((g) => (g.id === id ? { ...g, ...patch } : g)) }
    );

  const setCoverKind = (kind) => {
    if (kind === 'none') {
      if (f.cover) dropLocalFor(f.cover.id);
      setF((prev) => ({ ...prev, cover: null }));
      return;
    }
    setF((prev) => ({ ...prev, cover: prev.cover ? { ...prev.cover, kind } : newMedia(kind) }));
  };

  const addGallery = (kind) =>
    setF((prev) => ({ ...prev, gallery: [...prev.gallery, newMedia(kind)] }));

  const removeGallery = (id) => {
    dropLocalFor(id);
    setF((prev) => ({ ...prev, gallery: prev.gallery.filter((g) => g.id !== id) }));
  };

  const moveGallery = (index, dir) =>
    setF((prev) => {
      const next = [...prev.gallery];
      const to = index + dir;
      if (to < 0 || to >= next.length) return prev;
      [next[index], next[to]] = [next[to], next[index]];
      return { ...prev, gallery: next };
    });

  // ---- picking and processing files ----
  const pickFile = async (item, slot, file) => {
    const key = `${item.id}:${slot}`;
    const asImage = slot === 'poster' || item.kind === 'image';
    putLocal(key, { status: 'working', message: 'Processing…' });

    try {
      let blob;
      let ext;
      let message;
      if (asImage) {
        const out = await processImage(file);
        blob = out.blob;
        ext = out.ext;
        if (!out.resized && out.width === 0) {
          message = `${formatBytes(out.newBytes)}, kept as is`;
        } else if (out.resized) {
          message = `Resized to ${out.width}×${out.height}: ${formatBytes(out.originalBytes)} → ${formatBytes(out.newBytes)}`;
        } else {
          message = `Compressed: ${formatBytes(out.originalBytes)} → ${formatBytes(out.newBytes)}`;
        }
      } else {
        if (!file.type.startsWith('video/')) throw new Error("That doesn't look like a video file.");
        if (file.size > MAX_VIDEO_BYTES) {
          throw new Error(
            `This video is ${formatBytes(file.size)}. GitHub rejects files over 100 MB, so upload it to YouTube instead.`
          );
        }
        blob = file;
        ext = extOf(file.name, 'mp4');
        message =
          file.size > BIG_VIDEO_BYTES
            ? `${formatBytes(file.size)}. That's large, and a YouTube video would load much faster.`
            : formatBytes(file.size);
      }

      const taken = new Set();
      Object.entries(localRef.current).forEach(([k, l]) => {
        if (k !== key && l.filename) taken.add(l.filename);
      });
      const filename = uniqueName(
        slugify(baseName(file.name)) || (asImage ? 'photo' : 'video'),
        ext,
        taken
      );
      const path = `${MEDIA_DIR}/${filename}`;

      putLocal(key, {
        status: 'ready',
        blob,
        filename,
        previewUrl: URL.createObjectURL(blob),
        message,
        downloaded: false,
      });
      updateMedia(item.id, slot === 'poster' ? { poster: path } : { path, fileName: filename });
    } catch (err) {
      putLocal(key, { status: 'error', message: err.message || 'Could not read that file.' });
    }
  };

  const downloadFile = (file) => {
    downloadBlob(file.blob, file.name);
    setLocal((prev) => ({ ...prev, [file.key]: { ...prev[file.key], downloaded: true } }));
  };

  // ---- loading an existing post, drafts, starting over ----
  const loadPost = (postSlug) => {
    const p = POSTS.find((x) => x.slug === postSlug);
    if (!p) return;
    if (!isBlank(f) && !window.confirm('Replace what you have typed with this post?')) return;
    clearLocal();
    setF({
      ...makeEmpty(),
      title: p.title,
      date: p.date,
      mood: p.mood || '',
      tags: (p.tags || []).join(', '),
      body: p.body || '',
      cover: fromMedia(p.cover),
      gallery: (p.gallery || []).map(fromMedia).filter(Boolean),
    });
    setEditingSlug(p.slug);
    setSlugEdited(false);
    setSlugInput('');
    setErrors({});
  };

  const restoreDraft = () => {
    clearLocal();
    setF(draftOffer.f);
    setSlugInput(draftOffer.slugInput);
    setSlugEdited(draftOffer.slugEdited);
    setEditingSlug(draftOffer.editingSlug);
    setDraftOffer(null);
    setErrors({});
  };

  const discardDraft = () => {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* nothing to clear */
    }
    setDraftOffer(null);
  };

  const startOver = () => {
    clearLocal();
    setF(makeEmpty());
    setSlugInput('');
    setSlugEdited(false);
    setEditingSlug(null);
    setErrors({});
    setBlurb('');
    setAddToUpdates(false);
    setStage('write');
    setDraftStatus('');
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* nothing to clear */
    }
  };

  const handleStartOver = () => {
    if (!isBlank(f) && !window.confirm('Clear the form and delete the saved draft?')) return;
    startOver();
  };

  // ---- finishing ----
  const handleSubmit = (e) => {
    e.preventDefault();
    const next = validate(f, slug, editingSlug);
    setErrors(next);
    if (Object.keys(next).length > 0) {
      setTimeout(() => {
        document.querySelector('.composer-form [aria-invalid="true"]')?.focus();
      }, 0);
      return;
    }
    const existing = editingSlug ? getUpdates().find((u) => u.slug === editingSlug) : null;
    setBlurb(existing ? existing.blurb : makeBlurb(f.body));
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

  const editing = editingSlug ? POSTS.find((p) => p.slug === editingSlug) : null;
  const hadPromo = !!editingSlug && getUpdates().some((u) => u.slug === editingSlug);
  const wide = stage === 'write' && showPreview;

  // ---- result stage values ----
  const resultCover = toMedia(f.cover, local, false);
  const resultGallery = f.gallery.map((g) => toMedia(g, local, false)).filter(Boolean);
  const files = stage === 'result' ? collectFiles(f, local) : [];

  return (
    <div className={`composer ${wide ? 'composer--wide' : ''}`}>
      <section className="composer-intro">
        <p className="composer-eyebrow">Journal Composer</p>
        <h1 className="composer-title">{stage === 'result' ? 'Post ready' : 'Write a Post'}</h1>
        <p className="composer-subtitle">
          Write your post here. When you finish, it asks whether to add the post to the homepage
          Updates, then gives you ready-to-paste snippets and your resized photos.
        </p>
        <p className="composer-note">
          This page can&rsquo;t save to the site by itself yet, since that needs the live admin we&rsquo;re
          saving for last. For now it writes the code for you and prepares your files.
        </p>
      </section>

      {stage === 'write' && (
        <>
          {draftOffer && (
            <div className="jc-draft" role="region" aria-label="Saved draft">
              <p>
                You have an unfinished draft
                {draftOffer.savedAt
                  ? ` from ${new Date(draftOffer.savedAt).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}`
                  : ''}
                : <strong>{draftOffer.f.title.trim() || 'Untitled'}</strong>. Photos and videos you
                picked earlier need to be chosen again.
              </p>
              <div className="jc-draft-actions">
                <button type="button" className="jc-btn jc-btn--solid jc-btn--small" onClick={restoreDraft}>
                  Restore draft
                </button>
                <button type="button" className="jc-btn jc-btn--ghost jc-btn--small" onClick={discardDraft}>
                  Discard
                </button>
              </div>
            </div>
          )}

          <div className="composer-bar">
            <button
              type="button"
              className="jc-btn jc-btn--ghost jc-btn--small"
              aria-pressed={showPreview}
              onClick={() => setShowPreview((v) => !v)}
            >
              Live preview: {showPreview ? 'on' : 'off'}
            </button>
            {draftStatus && (
              <span className="composer-hint" role="status">
                {draftStatus}
              </span>
            )}
          </div>

          <div className={`composer-layout ${showPreview ? 'composer-layout--split' : ''}`}>
            <form className="composer-form" onSubmit={handleSubmit} noValidate>
              <Field
                id="c-load"
                label="Edit an existing post (optional)"
                hint="Loads a post into the form so you can change it and regenerate its snippet."
              >
                <select
                  id="c-load"
                  value=""
                  onChange={(e) => loadPost(e.target.value)}
                  aria-describedby="c-load-hint"
                >
                  <option value="">Choose a post…</option>
                  {SORTED_POSTS.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.title} ({p.date})
                    </option>
                  ))}
                </select>
              </Field>

              {editing && (
                <p className="composer-editing" role="status">
                  Editing <strong>{editing.title}</strong>. Its web address stays{' '}
                  <code>/blog/{editing.slug}</code> so existing links keep working.
                </p>
              )}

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

              <BodyField
                value={f.body}
                onChange={(body) => setF((prev) => ({ ...prev, body }))}
                error={errors.body}
              />

              <fieldset className="jc-group">
                <legend>Cover (optional)</legend>
                <p className="composer-hint">
                  Shown at the top of the post and as the thumbnail on the homepage card.
                </p>
                <Field id="c-coverType" label="Cover type">
                  <select
                    id="c-coverType"
                    value={f.cover ? f.cover.kind : 'none'}
                    onChange={(e) => setCoverKind(e.target.value)}
                  >
                    <option value="none">No cover</option>
                    <option value="image">Photo</option>
                    <option value="youtube">YouTube video</option>
                    <option value="video">Video file</option>
                  </select>
                </Field>
                {f.cover && (
                  <MediaEditor
                    item={f.cover}
                    heading="Cover details"
                    local={local}
                    errors={errors}
                    onChange={(patch) => updateMedia(f.cover.id, patch)}
                    onPick={pickFile}
                  />
                )}
              </fieldset>

              <fieldset className="jc-group">
                <legend>Gallery (optional)</legend>
                <p className="composer-hint">Extra photos and videos shown at the bottom of the post.</p>
                {f.gallery.map((g, i) => (
                  <MediaEditor
                    key={g.id}
                    item={g}
                    heading={`Gallery item ${i + 1}`}
                    local={local}
                    errors={errors}
                    onChange={(patch) => updateMedia(g.id, patch)}
                    onPick={pickFile}
                    controls={
                      <>
                        <button
                          type="button"
                          className="jc-textbtn"
                          disabled={i === 0}
                          onClick={() => moveGallery(i, -1)}
                          aria-label={`Move gallery item ${i + 1} up`}
                        >
                          Move up
                        </button>
                        <button
                          type="button"
                          className="jc-textbtn"
                          disabled={i === f.gallery.length - 1}
                          onClick={() => moveGallery(i, 1)}
                          aria-label={`Move gallery item ${i + 1} down`}
                        >
                          Move down
                        </button>
                        <button
                          type="button"
                          className="jc-textbtn jc-textbtn--danger"
                          onClick={() => removeGallery(g.id)}
                          aria-label={`Remove gallery item ${i + 1}`}
                        >
                          Remove
                        </button>
                      </>
                    }
                  />
                ))}
                <div className="jc-add-row">
                  <button type="button" className="jc-btn jc-btn--ghost jc-btn--small" onClick={() => addGallery('image')}>
                    + Photo
                  </button>
                  <button type="button" className="jc-btn jc-btn--ghost jc-btn--small" onClick={() => addGallery('youtube')}>
                    + YouTube video
                  </button>
                  <button type="button" className="jc-btn jc-btn--ghost jc-btn--small" onClick={() => addGallery('video')}>
                    + Video file
                  </button>
                </div>
              </fieldset>

              <Field
                id="c-slug"
                label="Web address"
                hint={
                  editingSlug
                    ? 'Locked while editing, so existing links keep working.'
                    : 'Made from the title. Change it only if you want something shorter.'
                }
                error={errors.slug}
              >
                <div className="composer-slug">
                  <span aria-hidden="true">/blog/</span>
                  <input
                    id="c-slug"
                    type="text"
                    value={slug}
                    disabled={!!editingSlug}
                    onChange={(e) => {
                      setSlugEdited(true);
                      setSlugInput(e.target.value.toLowerCase());
                    }}
                    {...aria('c-slug', true, errors.slug)}
                  />
                </div>
              </Field>

              <div className="composer-actions">
                <button type="submit" className="jc-btn jc-btn--solid" ref={finishRef}>
                  Finish post
                </button>
                <button type="button" className="jc-btn jc-btn--ghost" onClick={handleStartOver}>
                  Start over
                </button>
              </div>
            </form>

            {showPreview && (
              <aside className="jc-preview-wrap" aria-label="Live preview of your post">
                <p className="jc-preview-label">Live preview</p>
                {isBlank(f) ? (
                  <p className="composer-hint">Start writing and your post appears here.</p>
                ) : (
                  <div className="ud">
                    <PostContent post={previewPost} headingLevel={2} />
                  </div>
                )}
              </aside>
            )}
          </div>
        </>
      )}

      {stage === 'result' && (
        <section className="composer-result">
          <h2 className="composer-result-title" ref={resultHeadingRef} tabIndex={-1}>
            Your post is ready
          </h2>
          <p className="composer-subtitle">
            {addToUpdates
              ? 'Paste both snippets and save the files.'
              : 'Paste the snippet and save the file. The post appears on the Blog page, with no homepage card.'}
            {files.length > 0 && ' Then add your photos and videos so the post shows them.'}
          </p>

          <SnippetBlock
            step={1}
            title={editing ? 'The post (replaces the existing entry)' : 'The post'}
            where={
              editing
                ? `Open src/components/postsData.js, find the entry with slug: '${editing.slug}', and replace that whole { ... }, block with this.`
                : 'Open src/components/postsData.js and paste this inside the POSTS array, after the last entry.'
            }
            code={buildPostSnippet(f, slug, resultCover, resultGallery)}
          />

          {addToUpdates && (
            <SnippetBlock
              step={2}
              title={hadPromo ? 'The homepage card (replaces the existing one)' : 'The homepage card'}
              where={
                hadPromo
                  ? `Open src/components/updatesData.js, find the entry with post: '${slug}', and replace that whole { ... }, block with this.`
                  : 'Open src/components/updatesData.js and paste this inside the UPDATES array, after the last entry.'
              }
              code={buildPromoSnippet(slug, blurb)}
            />
          )}

          {!addToUpdates && hadPromo && (
            <p className="composer-note">
              This post still has a homepage card. To remove it, delete the entry with{' '}
              <code>post: &apos;{slug}&apos;</code> in updatesData.js.
            </p>
          )}

          {files.length > 0 && (
            <FilesTray step={addToUpdates ? 3 : 2} files={files} onDownload={downloadFile} />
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
          cover={toMedia(f.cover, local, true)}
          date={f.date}
          title={f.title}
          blurb={blurb}
          hadPromo={hadPromo}
          onBlurbChange={setBlurb}
          onResetBlurb={() => setBlurb(makeBlurb(f.body))}
          onYes={() => choose(true)}
          onNo={() => choose(false)}
          onClose={closePrompt}
        />
      )}
    </div>
  );
}

export default JournalComposer;