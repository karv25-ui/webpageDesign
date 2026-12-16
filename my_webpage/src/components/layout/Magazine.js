/* This is the magazine component for the website/app. 
This will be a section that features articles, interviews, behind-the-scenes content, and other engaging content related to Kaptured Moment's work and the photography/videography industry in general.
This page will be presented in a magazine-style layout, with visually appealing graphics, typography, and interactive elements to create an immersive experience for users while also maintaining the overall aesthetic of the website/app. 
# The magazine section will include:
- Featured Articles: Articles that highlight specific projects & work of Kaptured Moment, providing insights into the creative process, challenges faced, and the stories behind the photographs.
- Interviews: Conversations with photographers, videographers, creative directors, and other professionals in the industry, sharing their exeriences,
tips, & advice for other creatives. 
* Interviews will also include documentary type content, showcasing the full extent behind the creative. Creating a dynamic experience for user to understand the full story behind the work of Kaptured Moment and the other creatives. 
- Behind-the-Scenes Content: Exclusive content that gives users a front row seat to the creative process, showcasing everything that goes into creating nothing but the best work!
* The BTS content quality will be like an old school type of visual, giving users a nostalgic & authentic experience. (90's style, grainy, etc.) Only for the BTS content, not the main content of the magazine.
* With the way the Interviews and BTS content will be shot, users will be able to tell the difference between the two. Due to the style/quality of the visuals.
- Magazine Issues: All the issues for the Kaptured Magazine. It will be different editorials displaying the versatility of Kaptured Moment & the versatility of the muses as well. 
* Experencing the collabortation to he furthest extent. 
* All magazine issues will be different and have different styles to each magazine. Each issue will hold about **2-3 articles**
* Each issue will display the cover of each magazine created by Kaptured Moment. 
- The magazine component layout: 
* Each section will be shown similar to the other components, to maintain a stable desgin throughout the webpage/app.
* There are a couple options to go to when it comes to the display, can either be shown as cards or can be displayed on a dropdown side menu, where every section you put your cursor over it will show a cover of the specific section.
* Animations for each section & navigating thru each section will be smooth and visually appealing to the user. 
* There will be mouseover animations for each section. 
* Try to keep the style of this component as simple but also visually appealing as possible. Let the work do the talking.



*/

import { useEffect, useMemo, useRef } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import './Magazine.css';

/* ==========================================================================
   KAPTURED MAGAZINE
   Content lives in the two arrays below (code-edit workflow, same as Blog).
   Images / videos go in  public/magazine/  and are referenced as
   '/magazine/file.jpg'  (never '/public/...').

   ENTRY FIELDS
     slug         unique, lowercase-with-dashes (becomes /magazine/<slug>)
     section      'articles' | 'interviews' | 'bts' | 'issues'
     title        headline
     dek          one-line summary shown on cards (optional)
     date         'YYYY-MM-DD'
     cover        '/magazine/cover.jpg'  (optional, a placeholder shows if empty)
     coverAlt     describes the cover for screen readers (optional)
     body         text. Blank line = new paragraph.
                    "> text"  becomes a pull quote
                    "Q: ..." / "A: ..." become interview question / answer
     gallery      [{ src: '/magazine/a.jpg', alt: 'what is in the photo' }]
     video        { youtube: 'VIDEO_ID' }  or  { src: '/magazine/clip.mp4', captions: '/magazine/clip.vtt' }
     guest, role  interviews only
     documentary  interviews only: true = shows a "Documentary" tag
     issueNumber  issues only: 1, 2, 3 ...
     articles     issues only: slugs of the 2-3 pieces inside the issue
   ========================================================================== */

const SECTIONS = [
  {
    id: 'articles',
    label: 'Featured Articles',
    blurb: 'The stories, challenges and creative process behind our projects.',
    cover: '', // optional: '/magazine/section-articles.jpg' (else the newest cover is used)
  },
  {
    id: 'interviews',
    label: 'Interviews',
    blurb: 'Conversations and documentaries with photographers, filmmakers and creative directors.',
    cover: '',
  },
  {
    id: 'bts',
    label: 'Behind the Scenes',
    blurb: 'A front-row seat to the process, shot like old-school tape.',
    cover: '',
  },
  {
    id: 'issues',
    label: 'Issues',
    blurb: 'Every Kaptured Magazine editorial, each with a look of its own.',
    cover: '',
  },
];

// SAMPLE entries so you can see the layout. Delete them as you add real ones.
const ENTRIES = [
  {
    slug: 'sample-article',
    section: 'articles',
    title: 'Sample: the story behind a shoot',
    dek: 'Replace this with a real project story.',
    date: '2026-12-01',
    cover: '',
    coverAlt: '',
    body: `This is where the story starts. Blank lines make new paragraphs.

> A pull quote pulls the best line out of the piece.

Keep going here with the challenges, the people and the lessons from the day.`,
    gallery: [],
  },
  {
    slug: 'sample-interview',
    section: 'interviews',
    title: 'Sample: a conversation with a creative',
    dek: 'Replace this with a real interview.',
    date: '2026-11-20',
    guest: 'Guest Name',
    role: 'Photographer',
    documentary: true,
    cover: '',
    video: {}, // e.g. { youtube: 'dQw4w9WgXcQ' }
    body: `Q: How did you get started?

A: This is where the answer goes.`,
  },
  {
    slug: 'sample-bts',
    section: 'bts',
    title: 'Sample: setting up the shot',
    dek: 'Replace this with real behind-the-scenes footage.',
    date: '2026-11-10',
    cover: '',
    video: {},
    body: 'What was happening off camera.',
    gallery: [],
  },
  {
    slug: 'sample-issue',
    section: 'issues',
    title: 'Sample: the first editorial',
    dek: 'A short line about this issue and its theme.',
    date: '2026-12-05',
    issueNumber: 1,
    cover: '',
    articles: ['sample-article', 'sample-interview'],
  },
];

/* ------------------------------ helpers ---------------------------------- */

const PLACEHOLDER_GLYPH = { articles: 'Aa', interviews: '\u201C \u201D', bts: '\u25CF REC', issues: 'No.' };
const YT_ID = /^[\w-]{6,20}$/;

const byId = (id) => SECTIONS.find((s) => s.id === id);
const findEntry = (slug) => ENTRIES.find((e) => e.slug === slug);
const issueOf = (slug) =>
  ENTRIES.find((e) => e.section === 'issues' && (e.articles || []).includes(slug));
const pad = (n) => String(n).padStart(2, '0');

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function sortEntries(list) {
  return [...list].sort((a, b) =>
    a.section === 'issues' && b.section === 'issues'
      ? (b.issueNumber || 0) - (a.issueNumber || 0)
      : (b.date || '').localeCompare(a.date || '')
  );
}

function readingMinutes(text) {
  const words = (text || '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

function hasVideo(entry) {
  const v = entry.video || {};
  return Boolean((v.youtube && YT_ID.test(v.youtube)) || v.src);
}

function sectionCover(section) {
  if (section.cover) return section.cover;
  const withCover = sortEntries(ENTRIES.filter((e) => e.section === section.id && e.cover));
  return withCover[0] ? withCover[0].cover : '';
}

function ctaFor(entry) {
  if (entry.section === 'issues') return 'Open issue';
  return hasVideo(entry) ? 'Watch' : 'Read';
}

// Move focus to the page heading and start at the top (matches the other pages).
function useFocusHeading(dep) {
  const ref = useRef(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    if (ref.current) ref.current.focus({ preventScroll: true });
  }, [dep]);
  return ref;
}

/* ------------------------------ pieces ----------------------------------- */

function Cover({ src, alt = '', section, className = '' }) {
  if (src) {
    return (
      <img className={`mg-img ${className}`} src={src} alt={alt} loading="lazy" decoding="async" />
    );
  }
  return (
    <div className={`mg-ph mg-ph--${section} ${className}`} aria-hidden="true">
      <span>{PLACEHOLDER_GLYPH[section]}</span>
    </div>
  );
}

function Grain() {
  return <span className="mg-bts-grain" aria-hidden="true" />;
}

function EntryCard({ entry, index = 0 }) {
  const isIssue = entry.section === 'issues';
  const count = (entry.articles || []).length;
  const meta = [
    isIssue && entry.issueNumber != null ? `Issue ${pad(entry.issueNumber)}` : '',
    isIssue ? `${count} ${count === 1 ? 'piece' : 'pieces'}` : entry.guest || '',
    isIssue ? '' : formatDate(entry.date),
  ]
    .filter(Boolean)
    .join(' \u00B7 ');

  return (
    <article className={`mg-card mg-card--${entry.section}`} style={{ '--i': index }}>
      <div className="mg-card-media">
        <Cover src={entry.cover} section={entry.section} />
        {entry.section === 'bts' && (
          <>
            <Grain />
            <span className="mg-bts-rec" aria-hidden="true">{'\u25CF'} REC</span>
          </>
        )}
        {hasVideo(entry) && <span className="mg-play" aria-hidden="true">{'\u25B6'}</span>}
        {entry.documentary && <span className="mg-tag">Documentary</span>}
      </div>
      <div className="mg-card-body">
        {meta && <p className="mg-meta">{meta}</p>}
        <h3 className="mg-card-title">
          <Link className="mg-card-link" to={`/magazine/${entry.slug}`}>
            {entry.title}
          </Link>
        </h3>
        {entry.dek && <p className="mg-dek">{entry.dek}</p>}
        <span className="mg-more" aria-hidden="true">
          {ctaFor(entry)} <span className="mg-arrow">{'\u2192'}</span>
        </span>
      </div>
    </article>
  );
}

function Body({ text, drop }) {
  const blocks = (text || '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  if (!blocks.length) return null;
  return (
    <div className={`mg-body${drop ? ' mg-body--drop' : ''}`}>
      {blocks.map((b, i) => {
        if (b.startsWith('> ')) {
          return (
            <blockquote key={i} className="mg-pull">
              <p>{b.slice(2)}</p>
            </blockquote>
          );
        }
        if (/^Q:\s/.test(b)) {
          return (
            <p key={i} className="mg-q">
              <span className="mg-qa"><span className="mg-sr">Question: </span><span aria-hidden="true">Q</span></span>
              {b.slice(2).trim()}
            </p>
          );
        }
        if (/^A:\s/.test(b)) {
          return (
            <p key={i} className="mg-a">
              <span className="mg-qa"><span className="mg-sr">Answer: </span><span aria-hidden="true">A</span></span>
              {b.slice(2).trim()}
            </p>
          );
        }
        return <p key={i}>{b}</p>;
      })}
    </div>
  );
}

function Media({ entry }) {
  const v = entry.video || {};
  if (v.youtube && YT_ID.test(v.youtube)) {
    return (
      <iframe
        className="mg-embed"
        src={`https://www.youtube-nocookie.com/embed/${v.youtube}`}
        title={`${entry.title} (video)`}
        loading="lazy"
        allow="encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    );
  }
  if (v.src) {
    return (
      <video className="mg-embed" controls preload="metadata" poster={entry.cover || undefined} src={v.src}>
        {v.captions && <track kind="captions" src={v.captions} srcLang="en" label="English" default />}
        Your browser can not play this video.
      </video>
    );
  }
  return (
    <img
      className="mg-embed mg-embed--img"
      src={entry.cover}
      alt={entry.coverAlt || `Cover for ${entry.title}`}
      decoding="async"
    />
  );
}

function Frame({ bts, date, children }) {
  if (!bts) return <div className="mg-frame">{children}</div>;
  return (
    <div className="mg-frame mg-frame--bts">
      <div className="mg-bts-media">{children}</div>
      <Grain />
      <span className="mg-bts-rec" aria-hidden="true">{'\u25CF'} REC</span>
      {date && <span className="mg-bts-date" aria-hidden="true">{formatDate(date).toUpperCase()}</span>}
    </div>
  );
}

/* ----------------------------- /magazine --------------------------------- */

export default function Magazine() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('section');
  const active = SECTIONS.some((s) => s.id === requested) ? requested : SECTIONS[0].id;
  const section = byId(active);

  const headingRef = useFocusHeading('index');
  const panelRef = useRef(null);
  const tabRefs = useRef({});

  const entries = useMemo(
    () => sortEntries(ENTRIES.filter((e) => e.section === active)),
    [active]
  );

  const counts = useMemo(() => {
    const c = {};
    SECTIONS.forEach((s) => {
      c[s.id] = ENTRIES.filter((e) => e.section === s.id).length;
    });
    return c;
  }, []);

  const choose = (id, scroll) => {
    setParams({ section: id }, { replace: true });
    if (scroll && panelRef.current) {
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      panelRef.current.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const onTabKey = (e, i) => {
    const last = SECTIONS.length - 1;
    const map = {
      ArrowRight: i + 1,
      ArrowDown: i + 1,
      ArrowLeft: i - 1,
      ArrowUp: i - 1,
      Home: 0,
      End: last,
    };
    if (!(e.key in map)) return;
    e.preventDefault();
    const next = SECTIONS[(map[e.key] + SECTIONS.length) % SECTIONS.length].id;
    choose(next, false);
    if (tabRefs.current[next]) tabRefs.current[next].focus();
  };

  return (
    <div className="mg-page">
      <header className="mg-head">
        <p className="mg-eyebrow">The Magazine</p>
        <h1 className="mg-title" ref={headingRef} tabIndex={-1}>
          Kaptured <em>Magazine</em>
        </h1>
        <p className="mg-lede">
          Stories, conversations and behind-the-scenes from the studio, plus every issue we have published.
        </p>
        <div className="mg-rule" aria-hidden="true" />
      </header>

      <div className="mg-tabs" role="tablist" aria-label="Magazine sections">
        {SECTIONS.map((s, i) => {
          const selected = s.id === active;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              id={`mg-tab-${s.id}`}
              aria-selected={selected}
              aria-controls="mg-panel"
              aria-label={s.label}
              aria-describedby={`mg-blurb-${s.id}`}
              tabIndex={selected ? 0 : -1}
              ref={(el) => {
                tabRefs.current[s.id] = el;
              }}
              className={`mg-tab mg-tab--${s.id}`}
              onClick={() => choose(s.id, true)}
              onKeyDown={(e) => onTabKey(e, i)}
            >
              <span className="mg-tab-media" aria-hidden="true">
                <Cover src={sectionCover(s)} section={s.id} />
                {s.id === 'bts' && <Grain />}
              </span>
              <span className="mg-tab-text">
                <span className="mg-tab-top">
                  <span className="mg-tab-num" aria-hidden="true">{pad(i + 1)}</span>
                  <span className="mg-tab-count" aria-hidden="true">{counts[s.id]}</span>
                </span>
                <span className="mg-tab-title">{s.label}</span>
                <span className="mg-tab-blurb" id={`mg-blurb-${s.id}`}>{s.blurb}</span>
                <span className="mg-tab-bar" aria-hidden="true" />
              </span>
            </button>
          );
        })}
      </div>

      <div
        className="mg-panel"
        id="mg-panel"
        role="tabpanel"
        aria-labelledby={`mg-tab-${active}`}
        ref={panelRef}
      >
        <div className="mg-panel-head">
          <h2 className="mg-h2">{section.label}</h2>
          <span className="mg-count">
            {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>
        <p className="mg-sr" aria-live="polite">
          {section.label}: {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
        </p>

        {entries.length ? (
          <div className={`mg-grid mg-grid--${active}`} key={active}>
            {entries.map((e, i) => (
              <EntryCard key={e.slug} entry={e} index={i} />
            ))}
          </div>
        ) : (
          <p className="mg-empty">Nothing here yet. Check back soon.</p>
        )}
      </div>
    </div>
  );
}

/* -------------------------- /magazine/:slug ------------------------------- */

export function MagazineEntry() {
  const { slug } = useParams();
  const entry = findEntry(slug);
  const headingRef = useFocusHeading(slug);

  if (!entry) {
    return (
      <div className="mg-page">
        <Link className="mg-back" to="/magazine">
          <span aria-hidden="true">{'\u2190'}</span> Back to the Magazine
        </Link>
        <h1 className="mg-dtitle" ref={headingRef} tabIndex={-1}>
          That piece is not in the magazine
        </h1>
        <p className="mg-lede">It may have moved or been removed.</p>
      </div>
    );
  }

  const section = byId(entry.section);
  const isIssue = entry.section === 'issues';
  const bts = entry.section === 'bts';
  const issue = issueOf(entry.slug);
  const inside = (entry.articles || []).map(findEntry).filter(Boolean);
  const showMedia = !isIssue && (hasVideo(entry) || entry.cover);

  const eyebrow =
    isIssue && entry.issueNumber != null ? `Issue ${pad(entry.issueNumber)}` : section.label;
  const meta = [
    formatDate(entry.date),
    entry.guest ? `${entry.guest}${entry.role ? `, ${entry.role}` : ''}` : '',
    entry.section === 'articles' && entry.body ? `${readingMinutes(entry.body)} min read` : '',
  ]
    .filter(Boolean)
    .join(' \u00B7 ');

  const head = (
    <header className="mg-dhead">
      <p className="mg-eyebrow">{eyebrow}</p>
      <h1 className="mg-dtitle" ref={headingRef} tabIndex={-1}>
        {entry.title}
      </h1>
      {entry.dek && <p className="mg-ddek">{entry.dek}</p>}
      {meta && <p className="mg-dmeta">{meta}</p>}
      <div className="mg-rule" aria-hidden="true" />
    </header>
  );

  return (
    <article className={`mg-page mg-detail mg-detail--${entry.section}`}>
      <Link className="mg-back" to={`/magazine?section=${entry.section}`}>
        <span aria-hidden="true">{'\u2190'}</span> Back to {section.label}
      </Link>

      {isIssue ? (
        <div className="mg-issue-head">
          <div className="mg-issue-cover">
            <Cover
              src={entry.cover}
              section="issues"
              alt={entry.coverAlt || `Cover of ${entry.title}`}
            />
          </div>
          {head}
        </div>
      ) : (
        head
      )}

      {showMedia && (
        <Frame bts={bts} date={entry.date}>
          <Media entry={entry} />
        </Frame>
      )}

      <Body text={entry.body} drop={entry.section === 'articles'} />

      {entry.gallery && entry.gallery.length > 0 && (
        <div className="mg-gallery">
          {entry.gallery.map((g, i) => (
            <figure key={i}>
              <img src={g.src} alt={g.alt || ''} loading="lazy" decoding="async" />
            </figure>
          ))}
        </div>
      )}

      {isIssue && (
        <section className="mg-inside" aria-labelledby="mg-inside-h">
          <h2 className="mg-h2" id="mg-inside-h">Inside this issue</h2>
          {inside.length ? (
            <div className="mg-grid">
              {inside.map((e, i) => (
                <EntryCard key={e.slug} entry={e} index={i} />
              ))}
            </div>
          ) : (
            <p className="mg-empty">The articles for this issue are on their way.</p>
          )}
        </section>
      )}

      {issue && (
        <aside className="mg-from">
          <p className="mg-meta">Featured in</p>
          <Link className="mg-from-link" to={`/magazine/${issue.slug}`}>
            {issue.issueNumber != null ? `Issue ${pad(issue.issueNumber)}: ` : ''}
            {issue.title}
          </Link>
        </aside>
      )}
    </article>
  );
}

export { SECTIONS, ENTRIES, EntryCard, Body, Media, Frame, Cover, hasVideo, formatDate };