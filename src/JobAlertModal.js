import React, { useState, useEffect, useRef } from 'react';

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

const FREQUENCY_OPTIONS = [
  { value: 'instant', label: 'Instant' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
];

export default function JobAlertModal({
  isOpen,
  initialKeyword,
  initialLocation,
  matchingCount,
  onCountMatches,
  onClose,
  onCreateAlert,
}) {
  const [keyword, setKeyword] = useState(initialKeyword || '');
  const [location, setLocation] = useState(initialLocation || '');
  const [email, setEmail] = useState('');
  const [frequency, setFrequency] = useState('daily');
  const [browserNotify, setBrowserNotify] = useState(false);
  const [error, setError] = useState('');
  const [permissionNote, setPermissionNote] = useState('');
  const [createdAlert, setCreatedAlert] = useState(null);

  const keywordInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setKeyword(initialKeyword || '');
      setLocation(initialLocation || '');
      setEmail('');
      setFrequency('daily');
      setBrowserNotify(false);
      setError('');
      setPermissionNote('');
      setCreatedAlert(null);

      setTimeout(() => {
        if (keywordInputRef.current) {
          keywordInputRef.current.focus();
        }
      }, 20);
    }
  }, [isOpen, initialKeyword, initialLocation]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const livePreviewCount = onCountMatches
    ? onCountMatches(keyword, location)
    : matchingCount;

  const handleToggleBrowserNotify = async (e) => {
    const checked = e.target.checked;
    setPermissionNote('');

    if (!checked) {
      setBrowserNotify(false);
      return;
    }

    if (typeof window === 'undefined' || !('Notification' in window)) {
      setBrowserNotify(false);
      setPermissionNote('Browser notifications are not supported in this browser.');
      return;
    }

    if (Notification.permission === 'granted') {
      setBrowserNotify(true);
      return;
    }

    if (Notification.permission === 'denied') {
      setBrowserNotify(false);
      setPermissionNote('Notifications are blocked in your browser settings.');
      return;
    }

    try {
      const result = await Notification.requestPermission();
      if (result === 'granted') {
        setBrowserNotify(true);
      } else {
        setBrowserNotify(false);
        setPermissionNote('Permission declined. You will still see alerts inside the app.');
      }
    } catch {
      setBrowserNotify(false);
      setPermissionNote('Could not request notification permission. Alerts stay active in-app.');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanKeyword = keyword.trim();
    const cleanLocation = location.trim();
    const cleanEmail = email.trim();

    if (!cleanKeyword && !cleanLocation) {
      setError('Enter a keyword or a location to match new jobs.');
      return;
    }

    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter a valid email address or leave it blank.');
      return;
    }

    setError('');
    const newAlert = onCreateAlert({
      keyword: cleanKeyword,
      location: cleanLocation,
      email: cleanEmail,
      frequency,
      browserNotify,
    });
    setCreatedAlert(newAlert);
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const previewSummary =
    keyword.trim() || location.trim()
      ? `${livePreviewCount} live ${livePreviewCount === 1 ? 'role' : 'roles'} currently match`
      : 'Enter a keyword or location to preview current matches';

  return (
    <div
      className="modal-overlay"
      role="presentation"
      onClick={handleBackdropClick}
    >
      <div
        className="alert-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="job-alert-modal-title"
      >
        <div className="alert-modal-header">
          <div className="alert-modal-title-group">
            <div className="alert-modal-icon" aria-hidden="true">
              {createdAlert ? <CheckIcon /> : <BellIcon />}
            </div>
            <div>
              <h2 id="job-alert-modal-title" className="alert-modal-title">
                {createdAlert ? 'Job alert created' : 'Set Job Alert'}
              </h2>
              <p className="alert-modal-subtitle">
                {createdAlert
                  ? 'We will highlight newly discovered matching jobs when listings refresh.'
                  : 'Get notified when new roles match your criteria.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <CloseIcon />
          </button>
        </div>

        {createdAlert ? (
          <div className="alert-modal-success">
            <div className="alert-success-summary">
              <div className="alert-success-criteria">
                {createdAlert.keyword && createdAlert.location
                  ? `${createdAlert.keyword} · ${createdAlert.location}`
                  : createdAlert.keyword || createdAlert.location}
              </div>
              <div className="alert-success-meta">
                <span>
                  {FREQUENCY_OPTIONS.find((opt) => opt.value === createdAlert.frequency)?.label} checks
                </span>
                {createdAlert.email && (
                  <>
                    <span className="meta-dot" aria-hidden="true">·</span>
                    <span>{createdAlert.email}</span>
                  </>
                )}
                {createdAlert.browserNotify && (
                  <>
                    <span className="meta-dot" aria-hidden="true">·</span>
                    <span>Browser notifications on</span>
                  </>
                )}
              </div>
            </div>

            <div className="alert-modal-actions">
              <button
                type="button"
                className="btn-secondary-action"
                onClick={() => setCreatedAlert(null)}
              >
                Create another
              </button>
              <button
                type="button"
                className="btn-primary-action"
                onClick={onClose}
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form className="alert-modal-form" onSubmit={handleSubmit} noValidate>
            <div className="modal-field-grid">
              <div className="modal-field">
                <label htmlFor="alert-keyword" className="modal-label">
                  Keyword
                </label>
                <input
                  ref={keywordInputRef}
                  id="alert-keyword"
                  type="text"
                  className="modal-input"
                  value={keyword}
                  onChange={(e) => {
                    setKeyword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="e.g. React, Backend, Designer"
                />
              </div>

              <div className="modal-field">
                <label htmlFor="alert-location" className="modal-label">
                  Location
                </label>
                <input
                  id="alert-location"
                  type="text"
                  className="modal-input"
                  value={location}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="e.g. Berlin, Remote"
                />
              </div>
            </div>

            <div className="modal-match-preview">{previewSummary}</div>

            <div className="modal-field">
              <label htmlFor="alert-email" className="modal-label">
                Email address <span className="modal-label-optional">(optional)</span>
              </label>
              <input
                id="alert-email"
                type="email"
                className="modal-input"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="you@example.com"
              />
              <span className="modal-helper-text">
                Alerts are saved in this browser and check live feeds on load and refresh. No emails are sent without a mail server.
              </span>
            </div>

            <div className="modal-field">
              <span className="modal-label">Check preference</span>
              <div className="segmented-control" role="radiogroup" aria-label="Check preference">
                {FREQUENCY_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={frequency === option.value}
                    className={`segmented-option${frequency === option.value ? ' is-selected' : ''}`}
                    onClick={() => setFrequency(option.value)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="modal-checkbox-row" htmlFor="alert-browser-notify">
              <input
                id="alert-browser-notify"
                type="checkbox"
                checked={browserNotify}
                onChange={handleToggleBrowserNotify}
              />
              <span>Also send browser push notifications when new matches arrive</span>
            </label>

            {permissionNote && <p className="modal-note">{permissionNote}</p>}
            {error && (
              <p className="modal-error" role="alert">
                {error}
              </p>
            )}

            <div className="alert-modal-actions">
              <button
                type="button"
                className="btn-secondary-action"
                onClick={onClose}
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary-action">
                Save Alert
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
