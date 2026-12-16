import { useEffect, useMemo, useRef, useState } from 'react';
import {
  SECTIONS,
  ENTRIES,
  EntryCard,
  Body,
  Media,
  Frame,
  Cover,
  hasVideo,
  formatDate,
} from './Magazine';
import {
  processImage,
  downloadBlob,
  copyText,
  formatBytes,
  slugify,
  fileExt,
  parseYouTubeId,
  jsString,
  jsTemplate,
} from '../mediaTools';
import './MagazineComposer.css';

/* ==========================================================================
   MAGAZINE COMPOSER  (/magazine-compose, not linked in the nav)
   Pick photos / videos, write the entry, preview it, then:
     1. download the files into  public/magazine/
     2. paste the generated entry into ENTRIES in Magazine.js
   Photos are resized to 1600px and re-saved, which also removes location data.
   Nothing is uploaded: it all happens in your browser.
   ========================================================================== */

const DRAFT_KEY = 'km-mag-composer-draft';
const BIG_VIDEO = 25 * 1024 * 1024;
const HUGE_VIDEO = 90 * 1024 * 1024;

const pad = (n) => String(n).padStart(2, '0');
const uid = () => Math.random().toString(36).slice(2, 8);
const tag = () => Math.random().toString(36).slice(2, 6);

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function makeEmpty() {
  return {
    section: 'articles',
    title: '',
    slug: '',
    slugTouched: false,
    dek: '',
    date: todayISO(),
    body: '',
    guest: '',
    role: '',
    documentary: false,
    issueNumber: '',
    articles: [],
    extra: '',
    videoMode: 'none',
    youtube: '',
  };
}

const pathAsset = (path, kind, alt = '') => ({ id: uid(), kind, path, alt, previewUrl: path, size: 0 });

function fromStored(s) {
  return s ? { id: uid(), kind: s.kind, path: s.path, alt: s.alt || '', previewUrl: s.path, size: 0 } : null;
}

const toStored = (a) => (a && !a.blob ? { kind: a.kind, path: a.path, alt: a.alt || '' } : null);

function loadDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    return d && d.f ? d : null;
  } catch (err) {
    return null;
  }
}

const revoke = (a) => {
  if (a && a.blob && a.previewUrl) URL.revokeObjectURL(a.previewUrl);
};

function entryToFields(e) {
  return {
    ...makeEmpty(),
    section: e.section,
    title: e.title || '',
    slug: e.slug,
    slugTouched: true,
    dek: e.dek || '',
    date: e.date || todayISO(),
    body: e.body || '',
    guest: e.guest || '',
    role: e.role || '',
    documentary: Boolean(e.documentary),
    issueNumber: e.issueNumber != null ? String(e.issueNumber) : '',
    articles: e.articles || [],
    videoMode: e.video && e.video.youtube ? 'youtube' : e.video && e.video.src ? 'file' : 'none',
    youtube: (e.video && e.video.youtube) || '',
  };
}

function issueArticles(f) {
  const extra = f.extra.split(',').map((s) => slugify(s)).filter(Boolean);
  return Array.from(new Set([...f.articles, ...extra]));
}

/* The entry object. preview = true uses temporary in-browser URLs for new files. */
function makeEntry(f, a, preview) {
  const slug = slugify(f.slug) || 'untitled';
  const nameOf = (asset, role) => `${slug}-${role}-${asset.tag}.${asset.ext}`;
  const pub = (asset, role) =>
    !asset ? '' : asset.blob ? (preview ? asset.previewUrl : `/magazine/${nameOf(asset, role)}`) : asset.path;

  const e = { slug, section: f.section, title: f.title.trim() };
  if (f.dek.trim()) e.dek = f.dek.trim();
  if (f.date) e.date = f.date;
  if (a.cover) {
    e.cover = pub(a.cover, 'cover');
    if (a.cover.alt.trim()) e.coverAlt = a.cover.alt.trim();
  }
  if (f.section === 'interviews') {
    if (f.guest.trim()) e.guest = f.guest.trim();
    if (f.role.trim()) e.role = f.role.trim();
    if (f.documentary) e.documentary = true;
  }
   if (f.section === 'issues') {
    e.issueNumber = parseInt(f.issueNumber, 10) || 0;
    e.articles = issueArticles(f);
    if (f.body.trim()) e.body = f.body.replace(/\s+$/, '');
    return e;
  }
  if (f.videoMode === 'youtube') {
    const id = parseYouTubeId(f.youtube);
    if (id) e.video = { youtube: id };
  } else if (f.videoMode === 'file' && a.video) {
    e.video = { src: pub(a.video, 'video') };
    if (a.captions) e.video.captions = pub(a.captions, 'captions');
  }
  if (f.body.trim()) e.body = f.body.replace(/\s+$/, '');
  if (a.gallery.length) e.gallery = a.gallery.map((g) => ({ src: pub(g, 'photo'), alt: g.alt.trim() }));
  return e;
}

/* The files that need to be saved into public/magazine/ */
function makeFiles(f, a) {
  const slug = slugify(f.slug) || 'untitled';
  const out = [];
  const add = (asset, role, label) => {
    if (asset && asset.blob) out.push({ asset, label, name: `${slug}-${role}-${asset.tag}.${asset.ext}` });
  };
  add(a.cover, 'cover', 'Cover');
  if (f.section !== 'issues') {
    a.gallery.forEach((g, i) => add(g, 'photo', `Photo ${i + 1}`));
    if (f.videoMode === 'file') {
      add(a.video, 'video', 'Video');
      if (a.video) add(a.captions, 'captions', 'Captions');
    }
  }
  return out;
}

function entryToSource(e) {
  const L = [];
  const s = (k, v) => L.push(`    ${k}: ${jsString(v)},`);
  s('slug', e.slug);
  s('section', e.section);
  s('title', e.title);
  if (e.dek) s('dek', e.dek);
  if (e.date) s('date', e.date);
  if (e.issueNumber != null) L.push(`    issueNumber: ${e.issueNumber},`);
  if (e.guest) s('guest', e.guest);
  if (e.role) s('role', e.role);
  if (e.documentary) L.push('    documentary: true,');
  if (e.cover) s('cover', e.cover);
  if (e.coverAlt) s('coverAlt', e.coverAlt);
  if (e.video) {
    const parts = Object.entries(e.video).map(([k, v]) => `${k}: ${jsString(v)}`);
    L.push(`    video: { ${parts.join(', ')} },`);
  }
  if (e.articles) L.push(`    articles: [${e.articles.map(jsString).join(', ')}],`);
  if (e.body) L.push(`    body: ${jsTemplate(e.body)},`);
  if (e.gallery) {
    L.push('    gallery: [');
    e.gallery.forEach((g) => L.push(`      { src: ${jsString(g.src)}, alt: ${jsString(g.alt)} },`));
    L.push('    ],');
  }
  return `  {\n${L.join('\n')}\n  },`;
}

function PagePreview({ entry }) {
  const section = SECTIONS.find((s) => s.id === entry.section);
  const isIssue = entry.section === 'issues';
  const meta = [
    formatDate(entry.date),
    entry.guest ? `${entry.guest}${entry.role ? `, ${entry.role}` : ''}` : '',
  ]
    .filter(Boolean)
    .join(' \u00B7 ');
  return (
    <div className={`mg-detail mg-detail--${entry.section}`}>
      <header className="mg-dhead">
        <p className="mg-eyebrow">
          {isIssue && entry.issueNumber ? `Issue ${pad(entry.issueNumber)}` : section.label}
        </p>
        <div className="mg-dtitle">{entry.title}</div>
        {entry.dek && <p className="mg-ddek">{entry.dek}</p>}
        {meta && <p className="mg-dmeta">{meta}</p>}
        <div className="mg-rule" aria-hidden="true" />
      </header>
      {isIssue && (
        <div className="mg-issue-cover mc-issue-cover">
          <Cover src={entry.cover} section="issues" alt={entry.coverAlt || ''} />
        </div>
      )}
      {!isIssue && (hasVideo(entry) || entry.cover) && (
        <Frame bts={entry.section === 'bts'} date={entry.date}>
          <Media entry={entry} />
        </Frame>
      )}
      <Body text={entry.body} drop={entry.section === 'articles'} />
      {entry.gallery && entry.gallery.length > 0 && (
        <div className="mg-gallery">
          {entry.gallery.map((g, i) => (
            <figure key={i}>
              <img src={g.src} alt={g.alt || ''} />
            </figure>
          ))}
        </div>
      )}
      {isIssue && (
        <p className="mg-meta">Inside: {(entry.articles || []).join(', ') || 'no articles yet'}</p>
      )}
    </div>
  );
}

export default function MagazineComposer() {
  const headingRef = useRef(null);
  const bodyRef = useRef(null);
  const [initial] = useState(loadDraft);
  const [f, setF] = useState(() => (initial ? initial.f : makeEmpty()));
  const [editing, setEditing] = useState(initial ? initial.editing || '' : '');
  const [cover, setCover] = useState(() => fromStored(initial && initial.cover));
  const [gallery, setGallery] = useState(() => ((initial && initial.gallery) || []).map(fromStored));
  const [video, setVideo] = useState(() => fromStored(initial && initial.video));
  const [captions, setCaptions] = useState(() => fromStored(initial && initial.captions));
  const [mode, setMode] = useState('page');
  const [busy, setBusy] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [showRestored, setShowRestored] = useState(Boolean(initial));

  const live = useRef({});
  live.current = { cover, gallery, video, captions };

  useEffect(() => {
    window.scrollTo(0, 0);
    if (headingRef.current) headingRef.current.focus({ preventScroll: true });
    return () => {
      const L = live.current;
      [L.cover, L.video, L.captions, ...(L.gallery || [])].forEach(revoke);
    };
  }, []);

  // draft autosave (text fields and files already in public/; new files can not be kept)
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({
            f,
            editing,
            cover: toStored(cover),
            gallery: gallery.map(toStored).filter(Boolean),
            video: toStored(video),
            captions: toStored(captions),
          })
        );
      } catch (err) {
        /* storage full or blocked: skip */
      }
    }, 400);
    return () => clearTimeout(t);
  }, [f, editing, cover, gallery, video, captions]);

  const isIssue = f.section === 'issues';
  const isInterview = f.section === 'interviews';
  const cleanSlug = slugify(f.slug);
  const assets = useMemo(() => ({ cover, gallery, video, captions }), [cover, gallery, video, captions]);

  const dirty = Boolean(f.title || f.body || f.dek || cover || gallery.length || video);
  const confirmDiscard = () =>
    !dirty || window.confirm('Replace what you are working on? Unsaved changes will be lost.');

  const set = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setF((s) => ({ ...s, [k]: v }));
  };
  const onTitle = (e) => {
    const title = e.target.value;
    setF((s) => ({ ...s, title, slug: s.slugTouched ? s.slug : slugify(title) }));
  };
  const onSlug = (e) => setF((s) => ({ ...s, slug: slugify(e.target.value, true), slugTouched: true }));
  const toggleArticle = (slug) =>
    setF((s) => ({
      ...s,
      articles: s.articles.includes(slug) ? s.articles.filter((x) => x !== slug) : [...s.articles, slug],
    }));

  const clearAssets = () => {
    [cover, video, captions, ...gallery].forEach(revoke);
    setCover(null);
    setGallery([]);
    setVideo(null);
    setCaptions(null);
  };

  const startOver = () => {
    if (!confirmDiscard()) return;
    clearAssets();
    setF(makeEmpty());
    setEditing('');
    setError('');
    setStatus('Started a new entry.');
    setShowRestored(false);
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch (err) {
      /* ignore */
    }
  };

  const loadEntry = (slug) => {
    const e = ENTRIES.find((x) => x.slug === slug);
    if (!e || !confirmDiscard()) return;
    clearAssets();
    setF(entryToFields(e));
    setEditing(e.slug);
    setCover(e.cover ? pathAsset(e.cover, 'image', e.coverAlt) : null);
    setGallery((e.gallery || []).map((g) => pathAsset(g.src, 'image', g.alt)));
    setVideo(e.video && e.video.src ? pathAsset(e.video.src, 'video') : null);
    setCaptions(e.video && e.video.captions ? pathAsset(e.video.captions, 'captions') : null);
    setError('');
    setStatus(`Loaded "${e.title}". Paste the new entry over the old one when you are done.`);
    setShowRestored(false);
  };

  async function toImageAsset(file) {
    const r = await processImage(file);
    return {
      id: uid(),
      kind: 'image',
      tag: tag(),
      blob: r.blob,
      ext: r.ext,
      size: r.size,
      width: r.width,
      height: r.height,
      original: file.size,
      previewUrl: URL.createObjectURL(r.blob),
      alt: '',
    };
  }

  const onCover = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setBusy('Processing cover photo...');
    try {
      const a = await toImageAsset(file);
      revoke(cover);
      setCover((old) => (old && old.alt ? { ...a, alt: old.alt } : a));
      setStatus('Cover photo ready.');
    } catch (err) {
      setError(`${file.name}: ${err.message}`);
    }
    setBusy('');
  };

  const onGallery = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setError('');
    const ok = [];
    const bad = [];
    for (let i = 0; i < files.length; i += 1) {
      setBusy(`Processing photo ${i + 1} of ${files.length}...`);
      try {
        ok.push(await toImageAsset(files[i]));
      } catch (err) {
        bad.push(`${files[i].name}: ${err.message}`);
      }
    }
    setGallery((g) => [...g, ...ok]);
    if (bad.length) setError(bad.join(' '));
    setStatus(`${ok.length} photo${ok.length === 1 ? '' : 's'} added.`);
    setBusy('');
  };

  const onVideo = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!String(file.type).startsWith('video/')) {
      setError(`${file.name} is not a video file.`);
      return;
    }
    setError('');
    revoke(video);
    setVideo({
      id: uid(),
      kind: 'video',
      tag: tag(),
      blob: file,
      ext: fileExt(file.name) || 'mp4',
      size: file.size,
      previewUrl: URL.createObjectURL(file),
      alt: '',
    });
    setStatus('Video ready.');
  };

  const onCaptions = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (fileExt(file.name) !== 'vtt') {
      setError('Captions must be a .vtt file.');
      return;
    }
    setError('');
    revoke(captions);
    setCaptions({
      id: uid(),
      kind: 'captions',
      tag: tag(),
      blob: file,
      ext: 'vtt',
      size: file.size,
      previewUrl: URL.createObjectURL(file),
      alt: '',
    });
  };

  const removeGallery = (id) =>
    setGallery((g) => {
      const hit = g.find((x) => x.id === id);
      revoke(hit);
      return g.filter((x) => x.id !== id);
    });
  const moveGallery = (i, d) =>
    setGallery((g) => {
      const j = i + d;
      if (j < 0 || j >= g.length) return g;
      const c = [...g];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });
  const setGalleryAlt = (id, alt) => setGallery((g) => g.map((x) => (x.id === id ? { ...x, alt } : x)));

  const insertToken = (token) => {
    const ta = bodyRef.current;
    const pos = ta ? ta.selectionStart : f.body.length;
    const before = f.body.slice(0, pos);
    const after = f.body.slice(pos);
    let lead = '';
    if (before && !before.endsWith('\n\n')) lead = before.endsWith('\n') ? '\n' : '\n\n';
    const next = `${before}${lead}${token}${after}`;
    setF((s) => ({ ...s, body: next }));
    const caret = before.length + lead.length + token.length;
    requestAnimationFrame(() => {
      if (bodyRef.current) {
        bodyRef.current.focus();
        bodyRef.current.setSelectionRange(caret, caret);
      }
    });
  };

  /* ---------- derived ---------- */
  const slugClash = ENTRIES.some((x) => x.slug === cleanSlug && x.slug !== editing);
  const problems = [];
  if (!f.title.trim()) problems.push('Add a title.');
  if (!cleanSlug) problems.push('Add a slug (the end of the web address).');
  if (slugClash) problems.push(`The slug "${cleanSlug}" belongs to another entry. Change it, or load that entry to edit it.`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) problems.push('Pick a date.');
  if (isIssue && !(parseInt(f.issueNumber, 10) > 0)) problems.push('Give the issue a number (1, 2, 3...).');
  if (!isIssue && f.videoMode === 'youtube' && f.youtube.trim() && !parseYouTubeId(f.youtube))
    problems.push('That YouTube link or ID is not recognised.');
  if (!isIssue && f.videoMode === 'file' && !video) problems.push('Pick a video file, or change the video option.');

  const warnings = [];
  if (cover && !cover.alt.trim()) warnings.push('The cover has no description for screen readers.');
  if (gallery.some((g) => !g.alt.trim())) warnings.push('Some gallery photos have no description for screen readers.');
  if (isIssue && (issueArticles(f).length < 2 || issueArticles(f).length > 3))
    warnings.push('Issues usually hold 2 to 3 articles.');
  if (f.videoMode === 'file' && video && video.blob && video.size > HUGE_VIDEO)
    warnings.push('This video is close to GitHub\u2019s 100 MB file limit. Use YouTube (unlisted) instead.');
  else if (f.videoMode === 'file' && video && video.blob && video.size > BIG_VIDEO)
    warnings.push('Large video files slow down your site and repo. YouTube (unlisted) is usually the better home.');

  const entry = useMemo(() => makeEntry(f, assets, false), [f, assets]);
  const previewEntry = useMemo(() => {
    const p = makeEntry(f, assets, true);
    return { ...p, title: p.title || 'Untitled' };
  }, [f, assets]);
  const files = useMemo(() => makeFiles(f, assets), [f, assets]);
  const source = useMemo(() => entryToSource(entry), [entry]);
  const otherEntries = ENTRIES.filter((x) => x.section !== 'issues' && x.slug !== editing);

  const doCopy = async () => {
    const ok = await copyText(source);
    setStatus(ok ? 'Entry copied. Paste it into ENTRIES in Magazine.js.' : 'Could not copy. Select the text and copy it by hand.');
  };
  const downloadOne = (item) => {
    downloadBlob(item.asset.blob, item.name);
    setStatus(`Downloaded ${item.name}.`);
  };
  const downloadAll = () => {
    files.forEach((item, i) => setTimeout(() => downloadBlob(item.asset.blob, item.name), i * 350));
    setStatus(`Downloading ${files.length} file${files.length === 1 ? '' : 's'}. Your browser may ask to allow multiple downloads.`);
  };

  /* ---------- render ---------- */
  return (
    <div className="mg-page mc-page">
      <header className="mg-head">
        <p className="mg-eyebrow">Admin tool</p>
        <h1 className="mg-title" ref={headingRef} tabIndex={-1}>
          Magazine <em>Composer</em>
        </h1>
        <p className="mg-lede">
          Add a photo, video or whole entry. Photos are resized and stripped of location data right here in
          your browser. Nothing is uploaded: you download the files, then paste the entry into Magazine.js.
        </p>
        <div className="mg-rule" aria-hidden="true" />
      </header>

      {showRestored && (
        <div className="mc-banner">
          <p>
            Your last draft was restored. Photos and videos you picked before are not kept in drafts, so pick
            them again.
          </p>
          <button type="button" className="mc-btn" onClick={() => setShowRestored(false)}>
            Dismiss
          </button>
        </div>
      )}

      <div className="mc-bar">
        <div className="mc-field mc-grow">
          <label className="mc-label" htmlFor="mc-load">Edit an existing entry</label>
          <select id="mc-load" className="mc-select" value="" onChange={(e) => loadEntry(e.target.value)}>
            <option value="">Choose an entry...</option>
            {ENTRIES.map((x) => (
              <option key={x.slug} value={x.slug}>
                {SECTIONS.find((s) => s.id === x.section).label}: {x.title}
              </option>
            ))}
          </select>
        </div>
        <button type="button" className="mc-btn" onClick={startOver}>
          Start a new entry
        </button>
      </div>

      <p className="mc-sr" role="status" aria-live="polite">{busy || status}</p>
      {busy && <p className="mc-busy" aria-hidden="true">{busy}</p>}
      {error && <p className="mc-error" role="alert">{error}</p>}
      {editing && (
        <p className="mc-note">
          Editing <strong>{editing}</strong>. When you are done, replace that entry in Magazine.js with the new one.
        </p>
      )}

      <div className="mc-grid">
        {/* ------------------------------ form ------------------------------ */}
        <form className="mc-form" onSubmit={(e) => e.preventDefault()} noValidate>
          <fieldset className="mc-set">
            <legend>The basics</legend>
            <div className="mc-field">
              <label className="mc-label" htmlFor="mc-section">Section</label>
              <select id="mc-section" className="mc-select" value={f.section} onChange={set('section')}>
                {SECTIONS.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>
            <div className="mc-field">
              <label className="mc-label" htmlFor="mc-title">Title</label>
              <input id="mc-title" className="mc-input" value={f.title} onChange={onTitle} />
            </div>
            <div className="mc-row">
              <div className="mc-field mc-grow">
                <label className="mc-label" htmlFor="mc-slug">Slug (web address)</label>
                <input
                  id="mc-slug"
                  className="mc-input"
                  value={f.slug}
                  onChange={onSlug}
                  aria-describedby="mc-slug-hint"
                  aria-invalid={slugClash}
                />
                <p className="mc-hint" id="mc-slug-hint">/magazine/{cleanSlug || '...'}</p>
              </div>
              <div className="mc-field">
                <label className="mc-label" htmlFor="mc-date">Date</label>
                <input id="mc-date" type="date" className="mc-input" value={f.date} onChange={set('date')} />
              </div>
            </div>
            <div className="mc-field">
              <label className="mc-label" htmlFor="mc-dek">One-line summary (shown on the card)</label>
              <input id="mc-dek" className="mc-input" value={f.dek} onChange={set('dek')} maxLength={160} />
            </div>
          </fieldset>

          <fieldset className="mc-set">
            <legend>{isIssue ? 'Issue cover' : 'Cover photo'}</legend>
            {cover && (
              <div className="mc-asset">
                <img className="mc-thumb" src={cover.previewUrl} alt="" />
                <div className="mc-asset-main">
                  <p className="mc-hint">
                    {cover.blob
                      ? `${formatBytes(cover.original)} \u2192 ${formatBytes(cover.size)}${cover.width ? `, ${cover.width}\u00D7${cover.height}` : ''}`
                      : `Already on the site: ${cover.path}`}
                  </p>
                  <label className="mc-label" htmlFor="mc-cover-alt">Describe it for screen readers</label>
                  <input
                    id="mc-cover-alt"
                    className="mc-input"
                    value={cover.alt}
                    onChange={(e) => setCover({ ...cover, alt: e.target.value })}
                  />
                  <button
                    type="button"
                    className="mc-btn mc-btn--quiet"
                    onClick={() => {
                      revoke(cover);
                      setCover(null);
                    }}
                  >
                    Remove cover
                  </button>
                </div>
              </div>
            )}
            <div className="mc-field">
              <label className="mc-label" htmlFor="mc-cover">{cover ? 'Replace the photo' : 'Choose a photo'}</label>
              <input id="mc-cover" className="mc-file" type="file" accept="image/*" onChange={onCover} />
            </div>
          </fieldset>

          {isInterview && (
            <fieldset className="mc-set">
              <legend>Interview details</legend>
              <div className="mc-row">
                <div className="mc-field mc-grow">
                  <label className="mc-label" htmlFor="mc-guest">Guest</label>
                  <input id="mc-guest" className="mc-input" value={f.guest} onChange={set('guest')} />
                </div>
                <div className="mc-field mc-grow">
                  <label className="mc-label" htmlFor="mc-role">Role</label>
                  <input id="mc-role" className="mc-input" value={f.role} onChange={set('role')} />
                </div>
              </div>
              <label className="mc-check">
                <input type="checkbox" checked={f.documentary} onChange={set('documentary')} />
                <span>This is a full documentary</span>
              </label>
            </fieldset>
          )}

          {isIssue && (
            <fieldset className="mc-set">
              <legend>Inside this issue</legend>
              <div className="mc-field">
                <label className="mc-label" htmlFor="mc-issue">Issue number</label>
                <input
                  id="mc-issue"
                  className="mc-input mc-short"
                  inputMode="numeric"
                  value={f.issueNumber}
                  onChange={set('issueNumber')}
                />
              </div>
              {otherEntries.length > 0 && (
                <div className="mc-checks" role="group" aria-label="Articles in this issue">
                  {otherEntries.map((x) => (
                    <label key={x.slug} className="mc-check">
                      <input
                        type="checkbox"
                        checked={f.articles.includes(x.slug)}
                        onChange={() => toggleArticle(x.slug)}
                      />
                      <span>{x.title}</span>
                    </label>
                  ))}
                </div>
              )}
              <div className="mc-field">
                <label className="mc-label" htmlFor="mc-extra">Other slugs (comma separated, for entries not added yet)</label>
                <input id="mc-extra" className="mc-input" value={f.extra} onChange={set('extra')} />
              </div>
            </fieldset>
          )}

          {!isIssue && (
            <fieldset className="mc-set">
              <legend>Video</legend>
              <div className="mc-radios" role="radiogroup" aria-label="Video source">
                {[
                  ['none', 'No video'],
                  ['youtube', 'YouTube link'],
                  ['file', 'A video file'],
                ].map(([val, label]) => (
                  <label key={val} className="mc-check">
                    <input
                      type="radio"
                      name="mc-video-mode"
                      checked={f.videoMode === val}
                      onChange={() => setF((s) => ({ ...s, videoMode: val }))}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
              {f.videoMode === 'youtube' && (
                <div className="mc-field">
                  <label className="mc-label" htmlFor="mc-yt">YouTube link or ID (unlisted works great)</label>
                  <input id="mc-yt" className="mc-input" value={f.youtube} onChange={set('youtube')} />
                </div>
              )}
              {f.videoMode === 'file' && (
                <>
                  <div className="mc-field">
                    <label className="mc-label" htmlFor="mc-video">Video file (MP4 works everywhere)</label>
                    <input id="mc-video" className="mc-file" type="file" accept="video/*" onChange={onVideo} />
                    {video && (
                      <p className="mc-hint">
                        {video.blob ? `${formatBytes(video.size)} \u00B7 saved as it is, no resizing` : `Already on the site: ${video.path}`}
                      </p>
                    )}
                  </div>
                  <div className="mc-field">
                    <label className="mc-label" htmlFor="mc-vtt">Captions (.vtt, optional but recommended)</label>
                    <input id="mc-vtt" className="mc-file" type="file" accept=".vtt" onChange={onCaptions} />
                  </div>
                </>
              )}
            </fieldset>
          )}

          
            <fieldset className="mc-set">
              <legend>The writing</legend>
              <div className="mc-tools" role="group" aria-label="Insert formatting">
                <button type="button" className="mc-btn mc-btn--small" onClick={() => insertToken('> ')}>Pull quote</button>
                <button type="button" className="mc-btn mc-btn--small" onClick={() => insertToken('Q: ')}>Question</button>
                <button type="button" className="mc-btn mc-btn--small" onClick={() => insertToken('A: ')}>Answer</button>
              </div>
              <div className="mc-field">
                <label className="mc-label" htmlFor="mc-body">
                    {isIssue 
                    ? 'Editorial text (shown on the issue page)' 
                    : 'Body text (shown on the entry page)'}
                </label>
                <textarea
                  id="mc-body"
                  ref={bodyRef}
                  className="mc-textarea"
                  rows={10}
                  value={f.body}
                  onChange={set('body')}
                />
              </div>
            </fieldset>
        

          {!isIssue && (
            <fieldset className="mc-set">
              <legend>Photo gallery</legend>
              {gallery.length > 0 && (
                <ul className="mc-list">
                  {gallery.map((g, i) => (
                    <li key={g.id} className="mc-asset">
                      <img className="mc-thumb" src={g.previewUrl} alt="" />
                      <div className="mc-asset-main">
                        <p className="mc-hint">
                          {g.blob ? `${formatBytes(g.original)} \u2192 ${formatBytes(g.size)}` : `Already on the site: ${g.path}`}
                        </p>
                        <label className="mc-label" htmlFor={`mc-alt-${g.id}`}>Photo {i + 1}: describe it</label>
                        <input
                          id={`mc-alt-${g.id}`}
                          className="mc-input"
                          value={g.alt}
                          onChange={(e) => setGalleryAlt(g.id, e.target.value)}
                        />
                        <div className="mc-tools">
                          <button type="button" className="mc-btn mc-btn--small" onClick={() => moveGallery(i, -1)} disabled={i === 0}>
                            Move earlier
                          </button>
                          <button
                            type="button"
                            className="mc-btn mc-btn--small"
                            onClick={() => moveGallery(i, 1)}
                            disabled={i === gallery.length - 1}
                          >
                            Move later
                          </button>
                          <button type="button" className="mc-btn mc-btn--small mc-btn--quiet" onClick={() => removeGallery(g.id)}>
                            Remove
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mc-field">
                <label className="mc-label" htmlFor="mc-gallery">Add photos (pick as many as you like)</label>
                <input id="mc-gallery" className="mc-file" type="file" accept="image/*" multiple onChange={onGallery} />
              </div>
            </fieldset>
          )}
        </form>

        {/* ----------------------- preview and output ----------------------- */}
        <div className="mc-side">
          <section className="mc-panel" aria-labelledby="mc-prev-h">
            <div className="mc-panel-head">
              <h2 className="mg-h2" id="mc-prev-h">Preview</h2>
              <div className="mc-tools" role="group" aria-label="Preview style">
                <button type="button" className="mc-btn mc-btn--small" aria-pressed={mode === 'page'} onClick={() => setMode('page')}>
                  Page
                </button>
                <button type="button" className="mc-btn mc-btn--small" aria-pressed={mode === 'card'} onClick={() => setMode('card')}>
                  Card
                </button>
              </div>
            </div>
            <div
              className="mc-preview"
              onClickCapture={(e) => {
                if (e.target.closest && e.target.closest('a')) e.preventDefault();
              }}
            >
              {mode === 'page' ? (
                <PagePreview entry={previewEntry} />
              ) : (
                <div className="mc-card-wrap">
                  <EntryCard entry={previewEntry} />
                </div>
              )}
            </div>
          </section>

          <section className="mc-panel" aria-labelledby="mc-out-h">
            <h2 className="mg-h2" id="mc-out-h">Save it</h2>
            {problems.length > 0 ? (
              <>
                <p className="mc-hint">Finish these first:</p>
                <ul className="mc-problems">
                  {problems.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <ol className="mc-steps">
                  <li>
                    {files.length
                      ? <>Download these files and put them in <code>public/magazine/</code>.</>
                      : 'No new files to save for this entry.'}
                    {files.length > 0 && (
                      <>
                        <ul className="mc-files">
                          {files.map((item) => (
                            <li key={item.name}>
                              <span>{item.label}: {item.name} ({formatBytes(item.asset.size)})</span>
                              <button type="button" className="mc-btn mc-btn--small" onClick={() => downloadOne(item)}>
                                Download
                              </button>
                            </li>
                          ))}
                        </ul>
                        {files.length > 1 && (
                          <button type="button" className="mc-btn" onClick={downloadAll}>
                            Download all {files.length} files
                          </button>
                        )}
                      </>
                    )}
                  </li>
                  <li>
                    {editing ? 'Replace the old entry in' : 'Paste this inside'} <code>ENTRIES</code> in <code>Magazine.js</code>.
                    <pre className="mc-code" tabIndex={0} aria-label="Generated entry">{source}</pre>
                    <button type="button" className="mc-btn mc-btn--primary" onClick={doCopy}>
                      Copy entry
                    </button>
                  </li>
                </ol>
                {warnings.length > 0 && (
                  <ul className="mc-warnings" aria-label="Suggestions">
                    {warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}