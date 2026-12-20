import React, { useState, useEffect } from 'react';
import usePWAInstall from './usePWAInstall';

function DownloadAppIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

export default function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showIOSGuide]);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button type="button" className="btn-install-app" onClick={install}>
        <DownloadAppIcon />
        <span>Install app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          className="btn-install-app"
          onClick={() => setShowIOSGuide(true)}
        >
          <DownloadAppIcon />
          <span>Install app</span>
        </button>

        {showIOSGuide && (
          <div
            className="modal-overlay"
            role="presentation"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowIOSGuide(false);
            }}
          >
            <div
              className="alert-modal ios-install-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="ios-install-title"
            >
              <h2 id="ios-install-title" className="alert-modal-title">
                Install on iPhone or iPad
              </h2>
              <p className="ios-install-steps">
                1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
                <br />
                3. Tap <strong>Add</strong> to launch GitHub Jobs like a native app.
              </p>
              <div className="alert-modal-actions">
                <button
                  type="button"
                  className="btn-primary-action"
                  onClick={() => setShowIOSGuide(false)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
