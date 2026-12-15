/* This is the Demos component for the website/app
* This component will show Demos of different coding projects that I've built from scratch.
* There will be 2 sections: Scratch Builds & Vibe Coding Builds. These will be the 2 sections in this component. 
# Scratch Builds:
* This section will be demos of projects that I've built from scratch to showcase to the users. 
* This section will allow users to test out the demo and give users a chance to experience the demo creating interactive expereinces & more.
* Users can provide feedback to each demo builds helping creating better functions & ideas.
# Vibe Coding Builds:
* This section will be demos of projets that I've built with AI coding tools & assistance.
* This section will allow users to test out the demo & give users a chance to experience the demo creating interactive experiences & more.
/*
* I want to add a little blurb about each demo build to give users a better understanding of what each demo is about.
* I want to add a link to each demo build so that users can click on the link and be taken to the demo build.
* I also the users to be able to experience the demo build without having to leave the website/app. I want to make it so that users can experience the demo build in a seamless way without having to leave the website/app.
* I want to have a section where I express the reason behind building this page/component. I want to express the reason behind building this page/component and why I think it's important to showcase my coding projects to the users.
* I want to express the importance of showcasing my coding projects to the users and how it can help me grow as a developer.
* Users will experience the demos in a seamless way without having to leave the website/app. 
*/

import { useEffect, useRef, useState } from 'react';
import emailjs from '@emailjs/browser';
import { FaExternalLinkAlt, FaGithub, FaExpand, FaCompress } from 'react-icons/fa';
import './Demos.css';

// ---- Why this page exists ----
// A first draft written from your notes. Rewrite it in your own voice.
// Each string in `paragraphs` is one paragraph.
const WHY = {
  heading: 'Why this page exists?',
  paragraphs: [
   "I built this page to showcase my coding projects and give users a chance to experience them in a seamless way.",
   "This is my opportunity to show off my skills and creativity as a developer & get feedback from you guys to help me grow as a developer!",
  ],
};

const SECTIONS = [
  {
    id: 'scratch',
    label: 'Scratch Builds:',
    description:
      'Projects I built from the ground up. Try them out, then tell me what you think so I can make them better.',
    feedbackByDefault: true,
  },
  {
    id: 'vibe',
    label: 'Vibe Coding Builds:',
    description:
      'Projects I built with AI coding tools and assistance. Try them out and see what that way of building can make.',
    feedbackByDefault: true,
  },
];

// ---- Your demos ----
// Add one object per project. Fields:
//   id         unique, lowercase, dashes (used for page element ids)
//   section    'scratch' or 'vibe'
//   title      project name
//   summary    the blurb: one or two sentences about what it is
//   tryThis    optional hint on what to try, e.g. 'Add a task, then drag it to reorder.'
//   tech       optional list of tags, e.g. ['React', 'Firebase']
//   url        the live demo. Must start with https://
//   embed      optional. Set to false if the site blocks embedding,
//              and only the "Open in new tab" button shows
//   repo       optional link to the code (GitHub, etc.)
//   thumbnail  optional { src: '/demos/name.jpg', alt: 'what it shows' }
//              (file goes in the public/demos folder; about 800px wide is plenty)
//   feedback   optional true/false to override the section default
//   height     optional embed height in px (default 560)
const DEMOS = [
  {
    id: 'vibe-coding-demo1',
    section: 'vibe',
    title: 'Frameshift - File Delivery App',
    summary: "A file delivery app built with Vibe Coding, allowing photographers and videographers to send large files to clients quickly and securely.",
    tryThis: 'Upload a file or folder and share the link with your client.',
    tech: ['TypeScript', 'React', 'Vibe Coding'],
    url: 'https://frameshift.world',
    feedback: true, // Give Feedback Button
  },
  // {
  //   id: 'my-first-demo',
  //   section: 'scratch',
  //   title: 'Demo name',
  //   summary: 'What it does, in a sentence or two.',
  //   tryThis: 'One thing worth trying first.',
  //   tech: ['React', 'CSS'],
  //   url: 'https://your-demo.vercel.app',
  //   repo: 'https://github.com/you/your-repo',
  //   thumbnail: { src: '/demos/my-first-demo.jpg', alt: 'Screenshot of the demo' },
  //   feedback: true | false, // Give Feedback Button, for false leave it out for (no)
  // },
];

const ids = DEMOS.map((d) => d.id);
if (new Set(ids).size !== ids.length) {
  console.warn('Demos.js: every demo needs a unique id.');
}

const FEEDBACK_TYPES = ['Idea', 'Something broke', 'Design', 'Other'];

const isHttps = (url) => typeof url === 'string' && url.startsWith('https://');

// ---- Feedback delivery ----
// Same EmailJS account/service as the other forms, with its own template.
// 1. In EmailJS, create a template with variables:
//    {{demo}} {{feedbackType}} {{name}} {{message}}
// 2. Add to .env:  REACT_APP_EMAILJS_FEEDBACK_TEMPLATE_ID=your_template_id
// 3. Restart npm start.
function sendFeedbackEmail(formEl) {
  return emailjs.sendForm(
    process.env.REACT_APP_EMAILJS_SERVICE_ID,
    process.env.REACT_APP_EMAILJS_FEEDBACK_TEMPLATE_ID,
    formEl,
    process.env.REACT_APP_EMAILJS_PUBLIC_KEY
  );
}

function FeedbackForm({ demo }) {
  const [values, setValues] = useState({
    feedbackType: FEEDBACK_TYPES[0],
    name: '',
    message: '',
  });
  const [error, setError] = useState('');
  const [status, setStatus] = useState('idle'); // idle | submitting | success | error
  const base = `fb-${demo.id}`;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!values.message.trim()) {
      setError('Please write a few words of feedback.');
      return;
    }
    setError('');
    setStatus('submitting');
    try {
      await sendFeedbackEmail(e.target);
      setStatus('success');
      setValues({ feedbackType: FEEDBACK_TYPES[0], name: '', message: '' });
    } catch (err) {
      setStatus('error');
    }
  };

  return (
    <form className="dm-form" onSubmit={handleSubmit} noValidate>
      <p className="dm-hint">
        Your feedback goes straight to my inbox. It isn&rsquo;t shown publicly.
      </p>

      <div className="dm-field">
        <label htmlFor={`${base}-type`}>What kind of feedback?</label>
        <select
          id={`${base}-type`}
          name="feedbackType"
          value={values.feedbackType}
          onChange={handleChange}
        >
          {FEEDBACK_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      <div className="dm-field">
        <label htmlFor={`${base}-name`}>Name (optional)</label>
        <input
          id={`${base}-name`}
          name="name"
          type="text"
          value={values.name}
          onChange={handleChange}
        />
      </div>

      <div className="dm-field">
        <label htmlFor={`${base}-message`}>Your feedback</label>
        <textarea
          id={`${base}-message`}
          name="message"
          rows={4}
          maxLength={2000}
          value={values.message}
          onChange={handleChange}
          aria-invalid={!!error}
          aria-describedby={error ? `${base}-error` : undefined}
        />
        {error && (
          <span id={`${base}-error`} className="dm-error" role="alert">
            {error}
          </span>
        )}
      </div>

      <input type="hidden" name="demo" value={demo.title} />

      <button type="submit" className="dm-btn dm-btn--solid" disabled={status === 'submitting'}>
        {status === 'submitting' ? 'Sending…' : 'Send feedback'}
      </button>

      <div aria-live="polite">
        {status === 'success' && (
          <p className="dm-status dm-status--success">
            Thank you! Your feedback was sent.
          </p>
        )}
        {status === 'error' && (
          <p className="dm-status dm-status--error">
            Something went wrong sending your feedback. Please try again, or reach out on the
            Contact page.
          </p>
        )}
      </div>
    </form>
  );
}

function DemoCard({ demo, allowFeedback }) {
  const [panel, setPanel] = useState(null); // null | 'demo' | 'feedback'
  const [isFullscreen, setIsFullscreen] = useState(false);
  const frameWrapRef = useRef(null);

  const canEmbed = demo.embed !== false && isHttps(demo.url);
  // Not available on iPhone Safari, so the button hides itself there.
  const canFullscreen = typeof document !== 'undefined' && !!document.fullscreenEnabled;
  const demoPanelId = `dm-${demo.id}-demo`;
  const feedbackPanelId = `dm-${demo.id}-feedback`;
  const toggle = (name) => setPanel((p) => (p === name ? null : name));

  useEffect(() => {
    const onChange = () =>
      setIsFullscreen(document.fullscreenElement === frameWrapRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = () => {
    const el = frameWrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  };

  return (
    <article className={`dm-card ${panel ? 'dm-card--open' : ''}`}>
      {demo.thumbnail?.src && (
        <img
          src={demo.thumbnail.src}
          alt={demo.thumbnail.alt || ''}
          className="dm-thumb"
          loading="lazy"
        />
      )}

      <div className="dm-card-body">
        <h3 className="dm-card-title">{demo.title}</h3>
        <p className="dm-card-summary">{demo.summary}</p>

        {demo.tryThis && (
          <p className="dm-try">
            <strong>Try this:</strong> {demo.tryThis}
          </p>
        )}

        {demo.tech?.length > 0 && (
          <ul className="dm-tech" aria-label="Built with">
            {demo.tech.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}

        <div className="dm-actions">
          {canEmbed && (
            <button
              type="button"
              className="dm-btn dm-btn--solid"
              aria-expanded={panel === 'demo'}
              aria-controls={demoPanelId}
              onClick={() => toggle('demo')}
            >
              {panel === 'demo' ? 'Close demo' : 'Try it here'}
            </button>
          )}

          {isHttps(demo.url) && (
            <a
              href={demo.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`dm-btn ${canEmbed ? 'dm-btn--ghost' : 'dm-btn--solid'}`}
            >
              Open in new tab
              <FaExternalLinkAlt aria-hidden="true" className="dm-btn-icon" />
              <span className="dm-sr-only"> (opens in a new tab)</span>
            </a>
          )}

          {demo.repo && (
            <a
              href={demo.repo}
              target="_blank"
              rel="noopener noreferrer"
              className="dm-btn dm-btn--ghost"
            >
              <FaGithub aria-hidden="true" className="dm-btn-icon" />
              View code
              <span className="dm-sr-only"> (opens in a new tab)</span>
            </a>
          )}

          {allowFeedback && (
            <button
              type="button"
              className="dm-btn dm-btn--ghost"
              aria-expanded={panel === 'feedback'}
              aria-controls={feedbackPanelId}
              onClick={() => toggle('feedback')}
            >
              {panel === 'feedback' ? 'Close feedback' : 'Give feedback'}
            </button>
          )}
        </div>
      </div>

      {canEmbed && (
        <div id={demoPanelId} className="dm-panel" hidden={panel !== 'demo'}>
          {panel === 'demo' && (
            <>
              <div className="dm-frame-wrap" ref={frameWrapRef}>
                {canFullscreen && (
                  <div className="dm-frame-bar">
                    <button
                      type="button"
                      className="dm-btn dm-btn--ghost dm-btn--small"
                      onClick={toggleFullscreen}
                    >
                      {isFullscreen ? (
                        <FaCompress aria-hidden="true" className="dm-btn-icon" />
                      ) : (
                        <FaExpand aria-hidden="true" className="dm-btn-icon" />
                      )}
                      {isFullscreen ? 'Exit full screen' : 'Full screen'}
                    </button>
                  </div>
                )}
                <iframe
                  src={demo.url}
                  title={`${demo.title} live demo`}
                  className="dm-frame"
                  style={{ height: `min(${demo.height || 560}px, 75vh)` }}
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
                  allowFullScreen
                />
              </div>
              <p className="dm-hint">
                Blank or not loading? Some sites don&rsquo;t allow embedding. Use &ldquo;Open in
                new tab&rdquo; instead. On a phone, a new tab is usually the better experience.
              </p>
            </>
          )}
        </div>
      )}

      {allowFeedback && (
        <div id={feedbackPanelId} className="dm-panel" hidden={panel !== 'feedback'}>
          {panel === 'feedback' && <FeedbackForm demo={demo} />}
        </div>
      )}
    </article>
  );
}

function Demos() {
  return (
    <div className="demos">
      <section className="dm-intro">
        <p className="dm-eyebrow">Under the Hood</p>
        <h1 className="dm-title">Demos</h1>
        <span className="dm-rule" aria-hidden="true" />
        <p className="dm-subtitle">
          Software I&rsquo;ve built, ready to try. Launch a demo right on this page or in its own
          tab, click around, and where there&rsquo;s a feedback button, tell me what worked and
          what didn&rsquo;t.
        </p>
      </section>

      <section className="dm-why" aria-labelledby="dm-why-heading">
        <h2 id="dm-why-heading" className="dm-why-heading">{WHY.heading}</h2>
        {WHY.paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </section>

      {SECTIONS.map((section) => {
        const items = DEMOS.filter((d) => d.section === section.id);
        return (
          <section
            className="dm-section"
            key={section.id}
            aria-labelledby={`dm-sec-${section.id}`}
          >
            <h2 id={`dm-sec-${section.id}`} className="dm-heading">
              {section.label}
            </h2>
            <span className="dm-rule dm-rule--section" aria-hidden="true" />
            <p className="dm-section-desc">{section.description}</p>

            {items.length === 0 ? (
              <div className="dm-empty">
                Demos coming soon..
              </div>
            ) : (
              <div className="dm-grid">
                {items.map((demo) => (
                  <DemoCard
                    demo={demo}
                    key={demo.id}
                    allowFeedback={demo.feedback ?? section.feedbackByDefault}
                  />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

export default Demos;