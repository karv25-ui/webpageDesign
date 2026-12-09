import { useEffect, useState } from 'react';
import { FaArrowUp } from 'react-icons/fa';
import './BackToTop.css';

// How far down the page (in px) before the button appears.
const SHOW_AFTER_PX = 300;

function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const update = () => setVisible(window.scrollY > SHOW_AFTER_PX);
    update(); // covers a refresh that restores a scrolled position
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  const handleClick = () => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    // This button disappears once we're back at the top, which would drop
    // keyboard focus onto nothing. Park focus on the logo (the first thing
    // on the page) without scrolling again.
    document.querySelector('.logo-link')?.focus({ preventScroll: true });
  };

  if (!visible) return null;

  return (
    <button
      type="button"
      className="back-to-top"
      onClick={handleClick}
      aria-label="Back to top"
    >
      <FaArrowUp aria-hidden="true" />
    </button>
  );
}

export default BackToTop;