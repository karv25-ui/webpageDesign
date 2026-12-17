/* 
-- This is the sturcture for the Portfolio component for the website/app. This will showcase the work of Kaptured Moment. --

-Portfolio Layout
The portfolio will be displayed in a grid or carousel format. Each project will have a title, description, and image. 
Each project will be clickable to show more details. The animation will be smooth & appealing. 
Each project will be displayed like a card with a hover effect. *Projects can be grouped by category.*
Each project will have a unique design or theme to help users visually distinguish between the different types of work. The design will be consistent with the overall aesthetic of the website/app.
Each project will have a clear description to helps users understand the story, concept, inpsiration, etc behind the project. Description will be entertaining to engange the users to make them explore the project further.
*Each project will have a "View Project" button that will take users to a dedicated page for the porject, where they can see more images, *videos/bts*, and details about the project.* 
The project page will have a consistent design with the overall aesthetic of the website/app, and will include a clear call-to-action to encourage users to explore more projects or contact Kaptured Moment for inquiries.
Users will be able to rate or leave feedback on each project to help Kaptured Moment understand what resonates with the audience and improve future work.
^^^ This will also help build a community around the portfolio and encourage user engagement.^^^
^^^ Users will be able to share projects on social media to help increase visibility and reach for Kaptured Moment's work.^^^
^^^ Users will have the option to leave comments/feedback annonymously or with their name to encourage more honest and constructive feedback.^^^

- Categories
*Will be displayed in a sidebar or top navigation bar*
*Will be clickable to filter or browse the portfolio items*
*Will have a clear and intuitive design to help users find the type of work they are interested in*
*Will have breadcrumbs to help users navigate efficiently through the portfolio and find their way back to the main portfolio page*
*Will have a search bar to allow users to search for projects or potfolio items by keywords, tags, or categories*
*Will be displayed as a dropdown menu or a list of links to help users quickly access the different categories of work*

Each category will have a unique design or color scheme to help users visually distinguish between different types of work.

In the portfoilio, there will be categories to help users navigate through the different types of work. The categories will include:
- Photography
* This category will contain not all but most of the photography work of Kaptured Moment. 
* This will include a variety of photography styles, such as portrait, fashion, lifestyle, etc.
* Each project in this category will have a unique design or theme to help users visually distinguish between the different types of photography work.
* Each project will have a clear description to helps users understand the story, concept, inpsiration, etc behind the project. Description will be entertaining to engange the users to make them explore the project further.
* Each project will be displayed either as a slideshow, cards or some other visual presentation that will be pleasing to the user.
* Users will have the option to 'click to enlarge' on each photo & will display as a lightbox. Under the photo can either contain the description of the project/photo or just the title of the project/photo.
* Each photo will be displayed to it's highest quality. 
- Videography
* This category will contain all of the videography work of Kaptured Moment. 
* This category will contain music videos, highlight videos, short films, short form content, etc.
* This category will be broken into subcategories that're listed above ^^^
* In each video, users will be able to have full control and be able to adjust the controls of the video to their preference. 
* Each video will be displayed to it's highest quality.

- Event Coverage
* This category will contain all of the event coverage work of Kaptured Moment.
* This category will contain events such as birthdays, baby showers, grad
* uation parties, cookouts, etc.
* This category will be broken into subcategories that're listed above ^^^
* Each event coverage section will have a unique design or theme to help users visually distinguish between the different types of event coverage work.
* 
- Commercial
- Personal Projects
- Landscape 

*/

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import emailjs from '@emailjs/browser';
import { copyText } from '../mediaTools';
import './Portfolio.css';

/* ==========================================================================
   PORTFOLIO
   Content lives in CATEGORIES and PROJECTS below (code-edit workflow).
   Photos and videos go in  public/portfolio/  and are referenced as
   '/portfolio/file.jpg'  (never '/public/...').

   PROJECT FIELDS
     slug        unique, lowercase-with-dashes  (becomes /portfolio/<slug>)
     title       project name
     category    a CATEGORIES id, e.g. 'photography'
     sub         a sub-category id inside that category (optional)
     date        'YYYY-MM-DD'
     blurb       short teaser shown on the card
     story       the longer write-up: concept, inspiration, the story behind it.
                 A blank line starts a new paragraph.
     tags        ['golden hour', 'rooftop']   (searchable)
     cover       '/portfolio/cover.jpg'   (a themed placeholder shows if empty)
     coverAlt    describes the cover for screen readers
     accent      optional '#hex' to give this one project its own colour
     details     [{ label: 'Location', value: 'Montreal' }, ...]
     photos      [{ src, alt, title, caption }]   title/caption show under the photo
     videos      [{ title, youtube: 'ID' }  or  { title, src, poster, captions }]
                 add  bts: true  to list a video under "Behind the scenes"
   ========================================================================== */

const PINTEREST_BOARD = 'https://www.pinterest.com/kapturedmoment/portfolio/';

// Feedback is emailed to you through EmailJS. If your Contact page uses different
// variable names for the service ID or public key, change the first two lines here.
const EMAILJS = {
  service: process.env.REACT_APP_EMAILJS_SERVICE_ID,
  publicKey: process.env.REACT_APP_EMAILJS_PUBLIC_KEY,
  template: process.env.REACT_APP_EMAILJS_PORTFOLIO_TEMPLATE_ID,
};

export const CATEGORIES = [
  {
    id: 'photography',
    label: 'Photography',
    color: '#ff7a3d',
    blurb: 'Portraits, fashion, lifestyle and more.',
    subs: [
      { id: 'portraits', label: 'Portraits' },
      { id: 'fashion', label: 'Fashion' },
      { id: 'lifestyle', label: 'Lifestyle' },
      { id: 'maternity', label: 'Maternity' },
      { id: 'engagements', label: 'Engagements' },
      { id: 'self-portraits', label: 'Self-Portraits' },
    ],
  },
  {
    id: 'videography',
    label: 'Videography',
    color: '#5aa9c9',
    blurb: 'Music videos, highlights, short films and short-form content.',
    subs: [
      { id: 'music-videos', label: 'Music Videos' },
      { id: 'highlight-videos', label: 'Highlight Videos' },
      { id: 'short-films', label: 'Short Films' },
      { id: 'short-form', label: 'Short-Form Content' },
    ],
  },
  {
    id: 'events',
    label: 'Event Coverage',
    color: '#d4a054',
    blurb: 'Birthdays, baby showers, graduations, cookouts and weddings.',
    subs: [
      { id: 'birthdays', label: 'Birthdays' },
      { id: 'baby-showers', label: 'Baby Showers' },
      { id: 'graduation-parties', label: 'Graduation Parties' },
      { id: 'cookouts', label: 'Cookouts' },
      { id: 'weddings', label: 'Weddings' },
    ],
  },
  { id: 'commercial', label: 'Commercial', color: '#9b7bd4', blurb: 'Work made for brands and businesses.', subs: [] },
  { id: 'personal', label: 'Personal Projects', color: '#d46a8f', blurb: 'Work made just because.', subs: [] },
  { id: 'landscape', label: 'Landscape', color: '#7aa874', blurb: 'Places, light and weather.', subs: [] },
];

// SAMPLE projects so you can see the layout. Delete them as you add real ones.
export const PROJECTS = [
  {
    slug: 'sample-maternity-session',
    title: 'Sample: Golden Hour Maternity',
    category: 'photography',
    sub: 'maternity',
    date: '2026-12-01',
    blurb: 'Replace this with a short, intriguing teaser for the project.',
    story: `This is where the story goes: the concept, the inspiration and what made the session special.

A blank line starts a new paragraph.`,
    tags: ['golden hour', 'maternity', 'outdoor'],
    cover: '',
    coverAlt: '',
    details: [
      { label: 'Location', value: 'Add a place' },
      { label: 'Shot on', value: 'Add your camera and lens' },
    ],
    photos: [],
    videos: [],
  },
  {
    slug: 'sample-music-video',
    title: 'Sample: Night Drive Music Video',
    category: 'videography',
    sub: 'music-videos',
    date: '2026-11-18',
    blurb: 'Replace this with a teaser for a video project.',
    story: 'Tell the story behind the video here.',
    tags: ['music video', 'night'],
    cover: '',
    details: [],
    photos: [],
    videos: [],
  },
  {
    slug: 'sample-wedding-day',
    title: 'Sample: A Wedding Day',
    category: 'events',
    sub: 'weddings',
    date: '2026-10-09',
    blurb: 'Replace this with a teaser for an event.',
    story: 'Tell the story of the day here.',
    tags: ['wedding', 'event'],
    cover: '',
    details: [],
    photos: [],
    videos: [],
  },
  {
    slug: 'sample-coastline',
    title: 'Sample: Coastline at Dawn',
    category: 'landscape',
    sub: '',
    date: '2026-09-21',
    blurb: 'Replace this with a teaser for a landscape series.',
    story: 'Tell the story of the place and the light here.',
    tags: ['landscape', 'coast'],
    cover: '',
    details: [],
    photos: [],
    videos: [],
  },
];

/* ------------------------------ helpers ---------------------------------- */

const YT_ID = /^[\w-]{6,20}$/;
const enc = encodeURIComponent;

const catOf = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[0];
const subOf = (p) => catOf(p.category).subs.find((s) => s.id === p.sub) || null;
const colorOf = (p) => p.accent || catOf(p.category).color;
const findProject = (slug) => PROJECTS.find((p) => p.slug === slug);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function haystack(p) {
  const sub = subOf(p);
  return [
    p.title,
    p.blurb,
    p.story,
    (p.tags || []).join(' '),
    catOf(p.category).label,
    sub ? sub.label : '',
  ]
    .join(' ')
    .toLowerCase();
}

function matches(p, q) {
  const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const h = haystack(p);
  return tokens.every((t) => h.includes(t));
}

function mediaMeta(p) {
  const photos = (p.photos || []).length;
  const videos = (p.videos || []).length;
  return [photos ? plural(photos, 'photo') : '', videos ? plural(videos, 'video') : ''].filter(Boolean).join(' \u00B7 ');
}

function Paragraphs({ text }) {
  const blocks = (text || '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  return blocks.map((b, i) => <p key={i}>{b}</p>);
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

function Breadcrumbs({ items }) {
  return (
    <nav className="pf-crumbs" aria-label="Breadcrumb">
      <ol>
        {items.map((it, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${it.label}-${i}`}>
              {last || !it.to ? (
                <span aria-current={last ? 'page' : undefined}>{it.label}</span>
              ) : (
                <Link to={it.to}>{it.label}</Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function Cover({ project, alt = '' }) {
  if (project.cover) {
    return <img className="pf-img" src={project.cover} alt={alt} loading="lazy" decoding="async" />;
  }
  return (
    <div className="pf-ph" aria-hidden="true">
      <span>{catOf(project.category).label}</span>
    </div>
  );
}

function ProjectCard({ project, index = 0 }) {
  const cat = catOf(project.category);
  const sub = subOf(project);
  const meta = mediaMeta(project);
  return (
    <article className="pf-card" style={{ '--pf-accent': colorOf(project), '--i': index }}>
      <div className="pf-card-media">
        <Cover project={project} />
        <span className="pf-tag">{sub ? `${cat.label} \u00B7 ${sub.label}` : cat.label}</span>
      </div>
      <div className="pf-card-body">
        <h3 className="pf-card-title">{project.title}</h3>
        {project.blurb && <p className="pf-blurb">{project.blurb}</p>}
        {(project.tags || []).length > 0 && (
          <ul className="pf-tags" aria-label="Tags">
            {project.tags.slice(0, 4).map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}
        {meta && <p className="pf-meta">{meta}</p>}
        <Link className="pf-view" to={`/portfolio/${project.slug}`}>
          View Project<span className="pf-sr">: {project.title}</span>
          <span className="pf-arrow" aria-hidden="true">{'\u2192'}</span>
        </Link>
      </div>
    </article>
  );
}

// A grid of cards, or a swipeable carousel of them.
function Row({ projects, view, label }) {
  const ref = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  useEffect(() => {
    const measure = () => {
      const el = ref.current;
      if (!el) return;
      setEdge({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
    };
    measure();
    const el = ref.current;
    window.addEventListener('resize', measure);
    if (el) el.addEventListener('scroll', measure, { passive: true });
    return () => {
      window.removeEventListener('resize', measure);
      if (el) el.removeEventListener('scroll', measure);
    };
  }, [projects, view]);

  if (view !== 'carousel') {
    return (
      <div className="pf-grid">
        {projects.map((p, i) => (
          <ProjectCard key={p.slug} project={p} index={i} />
        ))}
      </div>
    );
  }

  const go = (dir) => {
    const el = ref.current;
    if (!el) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: calm ? 'auto' : 'smooth' });
  };

  return (
    <div className="pf-car">
      <div className="pf-car-ctrl">
        <button type="button" className="pf-circle" onClick={() => go(-1)} disabled={edge.start} aria-label={`Previous ${label} projects`}>
          {'\u2039'}
        </button>
        <button type="button" className="pf-circle" onClick={() => go(1)} disabled={edge.end} aria-label={`Next ${label} projects`}>
          {'\u203A'}
        </button>
      </div>
      <div className="pf-row" ref={ref} role="region" aria-label={`${label} projects`} tabIndex={0}>
        {projects.map((p, i) => (
          <ProjectCard key={p.slug} project={p} index={i} />
        ))}
      </div>
    </div>
  );
}

// Loads Pinterest's own board widget only when asked, so the page stays fast and
// Pinterest's scripts do not run for visitors who do not want them.
function PinterestBoard() {
  const [open, setOpen] = useState(false);
  const holder = useRef(null);

  useEffect(() => {
    if (!open || !holder.current) return;
    holder.current.innerHTML =
      `<a data-pin-do="embedBoard" data-pin-board-width="900" data-pin-scale-height="520" data-pin-scale-width="115" href="${PINTEREST_BOARD}"></a>`;
    if (window.PinUtils && window.PinUtils.build) {
      window.PinUtils.build(holder.current);
      return;
    }
    if (!document.querySelector('script[data-km-pinit]')) {
      const s = document.createElement('script');
      s.async = true;
      s.defer = true;
      s.src = 'https://assets.pinterest.com/js/pinit.js';
      s.setAttribute('data-km-pinit', '1');
      document.body.appendChild(s);
    }
  }, [open]);

  return (
    <section className="pf-pin" aria-labelledby="pf-pin-h">
      <h2 className="pf-h2" id="pf-pin-h">On Pinterest</h2>
      <p className="pf-lede">
        More frames, moodboards and inspiration live on the Kaptured Moment Pinterest board.
      </p>
      <div className="pf-actions">
        {!open && (
          <button type="button" className="pf-btn pf-btn--solid" onClick={() => setOpen(true)}>
            Show the board here
          </button>
        )}
        <a className="pf-btn" href={PINTEREST_BOARD} target="_blank" rel="noopener noreferrer">
          Open on Pinterest<span className="pf-sr"> (opens in a new tab)</span>
        </a>
      </div>
      {open && (
        <>
          <div className="pf-pin-holder" ref={holder} />
          <p className="pf-hint">
            Showing the board loads content from Pinterest. If nothing appears, use the Open on Pinterest button.
          </p>
        </>
      )}
    </section>
  );
}

/* ----------------------------- /portfolio -------------------------------- */

export default function Portfolio() {
  const [params, setParams] = useSearchParams();
  const category = CATEGORIES.find((c) => c.id === params.get('category')) || null;
  const sub = category ? category.subs.find((s) => s.id === params.get('sub')) || null : null;
  const q = params.get('q') || '';
  const view = params.get('view') === 'carousel' ? 'carousel' : 'grid';
  const headingRef = useFocusHeading('index');

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => {
      if (v) next.set(k, v);
      else next.delete(k);
    });
    setParams(next, { replace: true });
  };

  const all = useMemo(() => [...PROJECTS].sort((a, b) => (b.date || '').localeCompare(a.date || '')), []);
  const results = useMemo(
    () =>
      all.filter(
        (p) =>
          (!category || p.category === category.id) &&
          (!sub || p.sub === sub.id) &&
          matches(p, q)
      ),
    [all, category, sub, q]
  );
  const counts = useMemo(
    () => Object.fromEntries(CATEGORIES.map((c) => [c.id, PROJECTS.filter((p) => p.category === c.id).length])),
    []
  );

  const filtering = Boolean(category || q.trim());
  const grouped = !filtering;
  const groups = grouped
    ? CATEGORIES.map((c) => ({ c, items: results.filter((p) => p.category === c.id) })).filter((g) => g.items.length)
    : [];

  const crumbs = [{ label: 'Portfolio', to: category ? '/portfolio' : undefined }];
  if (category) {
    crumbs.push({ label: category.label, to: sub ? `/portfolio?category=${category.id}` : undefined });
    if (sub) crumbs.push({ label: sub.label });
  }

  const clearAll = () => setParams(new URLSearchParams(view === 'carousel' ? { view } : {}), { replace: true });

  return (
    <div className="pf-page">
      <header className="pf-head">
        <Breadcrumbs items={crumbs} />
        <p className="pf-eyebrow">Portfolio</p>
        <h1 className="pf-title" ref={headingRef} tabIndex={-1}>
          The <em>Work</em>
        </h1>
        <p className="pf-lede">
          Photography, film and events, each with a story behind it. Pick a project to see the whole thing.
        </p>
        <div className="pf-rule" aria-hidden="true" />
      </header>

      <div className="pf-filters">
        <div className="pf-searchbox">
          <label className="pf-sr" htmlFor="pf-search">Search projects, tags and categories</label>
          <input
            id="pf-search"
            type="search"
            className="pf-input"
            placeholder="Search projects, tags, categories"
            value={q}
            onChange={(e) => update({ q: e.target.value })}
          />
        </div>
        <div className="pf-toggle" role="group" aria-label="Layout">
          <button type="button" className="pf-btn pf-btn--small" aria-pressed={view === 'grid'} onClick={() => update({ view: '' })}>
            Grid
          </button>
          <button type="button" className="pf-btn pf-btn--small" aria-pressed={view === 'carousel'} onClick={() => update({ view: 'carousel' })}>
            Carousel
          </button>
        </div>
      </div>

      <div className="pf-chips pf-chips--cats" role="group" aria-label="Categories">
        <button type="button" className="pf-chip" aria-pressed={!category} onClick={() => update({ category: '', sub: '' })}>
          All work <span className="pf-n">{PROJECTS.length}</span>
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            className="pf-chip"
            style={{ '--pf-accent': c.color }}
            aria-pressed={category ? category.id === c.id : false}
            onClick={() => update({ category: c.id, sub: '' })}
          >
            <span className="pf-dot" aria-hidden="true" />
            {c.label} <span className="pf-n">{counts[c.id]}</span>
          </button>
        ))}
      </div>

      {category && category.subs.length > 0 && (
        <div
          className="pf-chips pf-chips--subs"
          role="group"
          aria-label={`${category.label} types`}
          style={{ '--pf-accent': category.color }}
        >
          <button type="button" className="pf-chip pf-chip--small" aria-pressed={!sub} onClick={() => update({ sub: '' })}>
            All {category.label}
          </button>
          {category.subs.map((s) => (
            <button
              key={s.id}
              type="button"
              className="pf-chip pf-chip--small"
              aria-pressed={sub ? sub.id === s.id : false}
              onClick={() => update({ sub: s.id })}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}

      <div className="pf-selects">
        <div>
          <label className="pf-label" htmlFor="pf-cat-select">Category</label>
          <select
            id="pf-cat-select"
            className="pf-input"
            value={category ? category.id : ''}
            onChange={(e) => update({ category: e.target.value, sub: '' })}
          >
            <option value="">All work</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
        </div>
        {category && category.subs.length > 0 && (
          <div>
            <label className="pf-label" htmlFor="pf-sub-select">Type</label>
            <select
              id="pf-sub-select"
              className="pf-input"
              value={sub ? sub.id : ''}
              onChange={(e) => update({ sub: e.target.value })}
            >
              <option value="">All {category.label}</option>
              {category.subs.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      <p className="pf-count" role="status" aria-live="polite">
        {plural(results.length, 'project')}
        {q.trim() ? ` matching \u201C${q.trim()}\u201D` : ''}
      </p>

      {results.length === 0 ? (
        <div className="pf-empty">
          <p>{PROJECTS.length ? 'No projects match that.' : 'Projects are on their way.'}</p>
          {filtering && (
            <button type="button" className="pf-btn" onClick={clearAll}>
              Clear filters
            </button>
          )}
        </div>
      ) : grouped ? (
        groups.map(({ c, items }) => (
          <section key={c.id} className="pf-group" style={{ '--pf-accent': c.color }} aria-labelledby={`pf-g-${c.id}`}>
            <div className="pf-group-head">
              <h2 className="pf-h2" id={`pf-g-${c.id}`}>{c.label}</h2>
              <Link className="pf-seeall" to={`/portfolio?category=${c.id}`}>
                See all {c.label}<span className="pf-sr"> projects</span> <span aria-hidden="true">{'\u2192'}</span>
              </Link>
            </div>
            <Row projects={items} view={view} label={c.label} />
          </section>
        ))
      ) : (
        <Row projects={results} view={view} label={category ? category.label : 'Search results'} />
      )}

      <PinterestBoard />
    </div>
  );
}

/* ------------------------- project page parts ---------------------------- */

function Lightbox({ photos, index, onIndex, onClose, title }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const touchX = useRef(null);
  const photo = photos[index];
  const go = (d) => onIndex((index + d + photos.length) % photos.length);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (closeRef.current) closeRef.current.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight' && photos.length > 1) {
        e.preventDefault();
        go(1);
      } else if (e.key === 'ArrowLeft' && photos.length > 1) {
        e.preventDefault();
        go(-1);
      } else if (e.key === 'Tab' && dialogRef.current) {
        const f = Array.from(dialogRef.current.querySelectorAll('button:not([disabled])'));
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (!dialogRef.current.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  return createPortal(
    <div
      className="pf-lb"
      role="dialog"
      aria-modal="true"
      aria-label={`${title}: photo viewer`}
      ref={dialogRef}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onTouchStart={(e) => {
        touchX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchX.current == null || photos.length < 2) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}
    >
      <button ref={closeRef} type="button" className="pf-lb-btn pf-lb-close" onClick={onClose} aria-label="Close photo viewer">
        {'\u00D7'}
      </button>
      {photos.length > 1 && (
        <button type="button" className="pf-lb-btn pf-lb-prev" onClick={() => go(-1)} aria-label="Previous photo">
          {'\u2039'}
        </button>
      )}
      <figure className="pf-lb-fig">
        <img className="pf-lb-img" src={photo.src} alt={photo.alt || ''} />
        <figcaption className="pf-lb-cap">
          <p className="pf-lb-title">{photo.title || title}</p>
          {photo.caption && <p className="pf-lb-text">{photo.caption}</p>}
          <p className="pf-lb-count">Photo {index + 1} of {photos.length}</p>
        </figcaption>
      </figure>
      {photos.length > 1 && (
        <button type="button" className="pf-lb-btn pf-lb-next" onClick={() => go(1)} aria-label="Next photo">
          {'\u203A'}
        </button>
      )}
      <p className="pf-sr" aria-live="polite">
        Photo {index + 1} of {photos.length}{photo.title ? `: ${photo.title}` : ''}
      </p>
    </div>,
    document.body
  );
}

function VideoBlock({ v, project }) {
  const title = v.title || `${project.title} video`;
  let player = null;
  if (v.youtube && YT_ID.test(v.youtube)) {
    player = (
      <iframe
        className="pf-video"
        src={`https://www.youtube-nocookie.com/embed/${v.youtube}`}
        title={title}
        loading="lazy"
        allow="encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    );
  } else if (v.src) {
    player = (
      <video className="pf-video" controls preload="metadata" poster={v.poster || undefined} src={v.src}>
        {v.captions && <track kind="captions" src={v.captions} srcLang="en" label="English" default />}
        Your browser can not play this video.
      </video>
    );
  }
  if (!player) return null;
  return (
    <figure className="pf-vfig">
      {player}
      {(v.title || v.note) && (
        <figcaption>
          {v.title && <strong>{v.title}</strong>}
          {v.note && <span>{v.note}</span>}
        </figcaption>
      )}
    </figure>
  );
}

function ShareBar({ project }) {
  const [msg, setMsg] = useState('');
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const url = `${origin}/portfolio/${project.slug}`;
  const text = `${project.title} by Kaptured Moment`;
  const media = project.cover ? `${origin}${project.cover}` : '';
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const share = async () => {
    try {
      await navigator.share({ title: project.title, text, url });
    } catch (err) {
      /* the person closed the share sheet */
    }
  };
  const copy = async () => {
    const ok = await copyText(url);
    setMsg(ok ? 'Link copied.' : 'Could not copy. Copy the address from your browser instead.');
  };

  const links = [
    media && ['Pinterest', `https://pinterest.com/pin/create/button/?url=${enc(url)}&media=${enc(media)}&description=${enc(text)}`],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`],
    ['X', `https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(url)}`],
  ].filter(Boolean);

  return (
    <section className="pf-block" aria-labelledby="pf-share-h">
      <h2 className="pf-h2" id="pf-share-h">Share this project</h2>
      <div className="pf-actions">
        {canShare && (
          <button type="button" className="pf-btn pf-btn--solid" onClick={share}>
            Share
          </button>
        )}
        <button type="button" className="pf-btn" onClick={copy}>
          Copy link
        </button>
        {links.map(([name, href]) => (
          <a key={name} className="pf-btn" href={href} target="_blank" rel="noopener noreferrer">
            {name}<span className="pf-sr"> (opens in a new tab)</span>
          </a>
        ))}
      </div>
      <p className="pf-sr" role="status" aria-live="polite">{msg}</p>
      {msg && <p className="pf-hint" aria-hidden="true">{msg}</p>}
    </section>
  );
}

function FeedbackForm({ project }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [nameMode, setNameMode] = useState('anon');
  const [name, setName] = useState('');
  const [trap, setTrap] = useState('');
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (trap) return; // a bot filled the hidden field
    if (!rating && !comment.trim()) {
      setError('Pick a star rating or write a comment first.');
      return;
    }
    if (nameMode === 'name' && !name.trim()) {
      setError('Add your name, or choose to stay anonymous.');
      return;
    }
    if (!EMAILJS.service || !EMAILJS.publicKey || !EMAILJS.template) {
      setError('Feedback is not switched on yet. Please try the Contact page instead.');
      return;
    }
    setStatus('sending');
    try {
      await emailjs.send(
        EMAILJS.service,
        EMAILJS.template,
        {
          project_title: project.title,
          project_slug: project.slug,
          project_url: `${window.location.origin}/portfolio/${project.slug}`,
          rating: rating ? `${rating} / 5` : 'not given',
          comment: comment.trim() || '(no comment)',
          name: nameMode === 'name' ? name.trim() : 'Anonymous',
        },
        { publicKey: EMAILJS.publicKey }
      );
      setStatus('sent');
    } catch (err) {
      setStatus('idle');
      setError('That did not send. Please try again in a moment.');
    }
  };

  if (status === 'sent') {
    return (
      <section className="pf-block" aria-labelledby="pf-fb-h">
        <h2 className="pf-h2" id="pf-fb-h">Rate this project</h2>
        <div className="pf-thanks" role="status">
          <p><strong>Thank you!</strong> Your feedback was sent to Kaptured Moment.</p>
          <button
            type="button"
            className="pf-btn"
            onClick={() => {
              setRating(0);
              setComment('');
              setName('');
              setNameMode('anon');
              setStatus('idle');
            }}
          >
            Send more feedback
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="pf-block" aria-labelledby="pf-fb-h">
      <h2 className="pf-h2" id="pf-fb-h">Rate this project</h2>
      <p className="pf-lede">
        What landed for you? Your feedback goes straight to Kaptured Moment and helps shape future work.
      </p>
      <form className="pf-form" onSubmit={submit} noValidate>
        <fieldset className="pf-stars">
          <legend>Your rating (optional)</legend>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className={n <= rating ? 'on' : ''}>
              <input type="radio" name="pf-rating" value={n} checked={rating === n} onChange={() => setRating(n)} />
              <span className="pf-star" aria-hidden="true">{'\u2605'}</span>
              <span className="pf-sr">{plural(n, 'star')}</span>
            </label>
          ))}
        </fieldset>

        <div className="pf-field">
          <label className="pf-label" htmlFor="pf-comment">Your comment (optional)</label>
          <textarea
            id="pf-comment"
            className="pf-input pf-textarea"
            rows={4}
            maxLength={1000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </div>

        <fieldset className="pf-names">
          <legend>How should we credit you?</legend>
          <label className="pf-check">
            <input type="radio" name="pf-name-mode" checked={nameMode === 'anon'} onChange={() => setNameMode('anon')} />
            <span>Anonymously</span>
          </label>
          <label className="pf-check">
            <input type="radio" name="pf-name-mode" checked={nameMode === 'name'} onChange={() => setNameMode('name')} />
            <span>With my name</span>
          </label>
          {nameMode === 'name' && (
            <div className="pf-field">
              <label className="pf-label" htmlFor="pf-name">Your name</label>
              <input id="pf-name" className="pf-input" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </div>
          )}
        </fieldset>

        <div className="pf-trap" aria-hidden="true">
          <label>
            Leave this empty
            <input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
          </label>
        </div>

        {error && <p className="pf-error" role="alert">{error}</p>}
        <button type="submit" className="pf-btn pf-btn--solid" disabled={status === 'sending'}>
          {status === 'sending' ? 'Sending...' : 'Send feedback'}
        </button>
      </form>
    </section>
  );
}

/* -------------------------- /portfolio/:slug ----------------------------- */

export function PortfolioProject() {
  const { slug } = useParams();
  const project = findProject(slug);
  const headingRef = useFocusHeading(slug);
  const [lb, setLb] = useState(null);
  const opener = useRef(null);

  if (!project) {
    return (
      <div className="pf-page">
        <Breadcrumbs items={[{ label: 'Portfolio', to: '/portfolio' }, { label: 'Not found' }]} />
        <h1 className="pf-title" ref={headingRef} tabIndex={-1}>That project is not here</h1>
        <p className="pf-lede">It may have moved or been removed.</p>
        <Link className="pf-btn pf-btn--solid" to="/portfolio">Back to the portfolio</Link>
      </div>
    );
  }

  const cat = catOf(project.category);
  const sub = subOf(project);
  const photos = (project.photos || []).filter((p) => p && p.src);
  const films = (project.videos || []).filter((v) => !v.bts);
  const bts = (project.videos || []).filter((v) => v.bts);
  const details = [
    { label: 'Category', value: sub ? `${cat.label}, ${sub.label}` : cat.label },
    project.date ? { label: 'Date', value: formatDate(project.date) } : null,
    ...(project.details || []),
  ].filter(Boolean);
  const related = [...PROJECTS]
    .filter((p) => p.slug !== project.slug && p.category === project.category)
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .slice(0, 3);

  const crumbs = [
    { label: 'Portfolio', to: '/portfolio' },
    { label: cat.label, to: `/portfolio?category=${cat.id}` },
  ];
  if (sub) crumbs.push({ label: sub.label, to: `/portfolio?category=${cat.id}&sub=${sub.id}` });
  crumbs.push({ label: project.title });

  const openPhoto = (i, el) => {
    opener.current = el;
    setLb(i);
  };
  const closePhoto = () => {
    setLb(null);
    requestAnimationFrame(() => {
      if (opener.current) opener.current.focus();
    });
  };

  return (
    <article className="pf-page pf-detail" style={{ '--pf-accent': colorOf(project) }}>
      <Breadcrumbs items={crumbs} />

      <header className="pf-dhead">
        <p className="pf-eyebrow pf-eyebrow--accent">{sub ? `${cat.label} \u00B7 ${sub.label}` : cat.label}</p>
        <h1 className="pf-dtitle" ref={headingRef} tabIndex={-1}>{project.title}</h1>
        {project.blurb && <p className="pf-ddek">{project.blurb}</p>}
        <div className="pf-rule" aria-hidden="true" />
      </header>

      {project.cover && (
        <div className="pf-hero">
          <img src={project.cover} alt={project.coverAlt || `${project.title} cover`} decoding="async" />
        </div>
      )}

      <div className="pf-cols">
        <section aria-labelledby="pf-story-h">
          <h2 className="pf-h2" id="pf-story-h">The story</h2>
          <div className="pf-story">
            <Paragraphs text={project.story} />
          </div>
          {(project.tags || []).length > 0 && (
            <ul className="pf-tags pf-tags--big" aria-label="Tags">
              {project.tags.map((t) => (
                <li key={t}>
                  <Link to={`/portfolio?q=${enc(t)}`}>{t}</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <aside aria-labelledby="pf-det-h">
          <h2 className="pf-h2" id="pf-det-h">Details</h2>
          <dl className="pf-details">
            {details.map((d, i) => (
              <div key={`${d.label}-${i}`}>
                <dt>{d.label}</dt>
                <dd>{d.value}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>

      {photos.length > 0 && (
        <section className="pf-block" aria-labelledby="pf-photos-h">
          <h2 className="pf-h2" id="pf-photos-h">Photos</h2>
          <p className="pf-hint">Select a photo to see it larger.</p>
          <div className="pf-photos">
            {photos.map((p, i) => (
              <button
                key={`${p.src}-${i}`}
                type="button"
                className="pf-photo"
                onClick={(e) => openPhoto(i, e.currentTarget)}
                aria-label={`Enlarge: ${p.alt || p.title || `photo ${i + 1}`}`}
              >
                <img src={p.src} alt="" loading="lazy" decoding="async" />
                <span className="pf-zoom" aria-hidden="true">{'\u2922'}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {films.length > 0 && (
        <section className="pf-block" aria-labelledby="pf-films-h">
          <h2 className="pf-h2" id="pf-films-h">{photos.length || project.category !== 'videography' ? 'Films' : 'Watch'}</h2>
          <div className="pf-videos">
            {films.map((v, i) => (
              <VideoBlock key={i} v={v} project={project} />
            ))}
          </div>
        </section>
      )}

      {bts.length > 0 && (
        <section className="pf-block" aria-labelledby="pf-bts-h">
          <h2 className="pf-h2" id="pf-bts-h">Behind the scenes</h2>
          <div className="pf-videos">
            {bts.map((v, i) => (
              <VideoBlock key={i} v={v} project={project} />
            ))}
          </div>
        </section>
      )}

      <ShareBar project={project} />
      <FeedbackForm project={project} />

      <section className="pf-cta" aria-labelledby="pf-cta-h">
        <h2 className="pf-h2" id="pf-cta-h">Like what you see?</h2>
        <p className="pf-lede">Tell us about your idea, or keep exploring the work.</p>
        <div className="pf-actions">
          <Link className="pf-btn pf-btn--solid" to="/contact">Start a project</Link>
          <Link className="pf-btn" to={`/portfolio?category=${cat.id}`}>More {cat.label}</Link>
          <Link className="pf-btn" to="/portfolio">All projects</Link>
        </div>
      </section>

      {related.length > 0 && (
        <section className="pf-block" aria-labelledby="pf-rel-h">
          <h2 className="pf-h2" id="pf-rel-h">More like this</h2>
          <div className="pf-grid">
            {related.map((p, i) => (
              <ProjectCard key={p.slug} project={p} index={i} />
            ))}
          </div>
        </section>
      )}

      {lb !== null && (
        <Lightbox photos={photos} index={lb} onIndex={setLb} onClose={closePhoto} title={project.title} />
      )}
    </article>
  );
}