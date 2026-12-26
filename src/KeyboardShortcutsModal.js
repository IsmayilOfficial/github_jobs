import React, { useEffect } from 'react';

const SHORTCUTS = [
  { keys: '/', description: 'Focus job search bar' },
  { keys: '1 – 5', description: 'Switch tabs (All Jobs, Saved, Alerts, Insights, Profile)' },
  { keys: '?', description: 'Show or hide this shortcuts guide' },
  { keys: 'Esc', description: 'Close open drawer or dialog' },
];

export default function KeyboardShortcutsModal({ isOpen, onClose }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-overlay"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="alert-modal shortcuts-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-modal-title"
      >
        <div className="alert-modal-header">
          <div>
            <h2 id="shortcuts-modal-title" className="alert-modal-title">
              Keyboard shortcuts
            </h2>
            <p className="alert-modal-subtitle">
              Navigate faster when you are outside text fields.
            </p>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <ul className="shortcuts-list">
          {SHORTCUTS.map((item) => (
            <li key={item.keys} className="shortcuts-row">
              <span className="shortcuts-desc">{item.description}</span>
              <kbd className="shortcut-kbd">{item.keys}</kbd>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
