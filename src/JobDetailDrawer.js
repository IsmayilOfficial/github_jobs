import React, { useEffect, useState } from 'react';
import { formatRelativeDate, getCompanyInitials, getFollowUpState, getStatusLabel, isSafeHttpUrl } from './jobUtils';

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function ExternalLinkIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}

function BookmarkIcon({ filled }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  );
}

export default function JobDetailDrawer({
  job,
  isSaved = false,
  isHidden = false,
  matchInfo = null,
  onClose,
  onToggleSave,
  onHide,
  onUnhide,
  onFilterByTag,
  onFilterByCompany,
  onDraftCoverLetter,
  onEditJob,
}) {
  const [logoFailed, setLogoFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLogoFailed(false);
    setCopied(false);
  }, [job && job.id]);

  useEffect(() => {
    if (!job) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [job, onClose]);

  if (!job) return null;

  const initials = getCompanyInitials(job.company);
  const dateLabel = formatRelativeDate(job.createdAt);
  const showLogo = Boolean(job.logo) && !logoFailed;
  const safeUrl = isSafeHttpUrl(job.url) ? job.url : '';
  const statusValue = job.status || 'saved';
  const followUpState = isSaved ? getFollowUpState(job.followUpDate, statusValue) : null;

  const metaParts = [
    job.location,
    job.type,
    job.salary,
    dateLabel,
    job.source,
    isSaved ? `Status: ${getStatusLabel(statusValue)}` : '',
  ].filter(Boolean);

  const visibleTags = Array.isArray(job.tags)
    ? job.tags.filter((t) => typeof t === 'string' && t.trim())
    : [];

  const handleCopyShareLink = async () => {
    let shareUrl = safeUrl;
    if (!shareUrl && typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('q', job.title || '');
      shareUrl = url.toString();
    }
    if (!shareUrl) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="drawer-overlay"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        className="job-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-job-title"
      >
        <div className="drawer-header">
          <div className="job-card-identity">
            <div className="company-avatar" aria-hidden="true">
              {showLogo ? (
                <img
                  src={job.logo}
                  alt={`${job.company} logo`}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoFailed(true)}
                />
              ) : (
                <span>{initials}</span>
              )}
            </div>
            <div className="job-card-titles">
              <h2 id="drawer-job-title" className="drawer-title">
                {job.title}
              </h2>
              {onFilterByCompany ? (
                <button
                  type="button"
                  className="job-company-btn"
                  onClick={() => {
                    onFilterByCompany(job.company);
                    onClose();
                  }}
                >
                  {job.company}
                </button>
              ) : (
                <div className="job-company">{job.company}</div>
              )}
            </div>
          </div>

          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close job details"
            title="Close (Esc)"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="drawer-body">
          <div className="job-meta" style={{ marginTop: 0 }}>
            {metaParts.map((part, idx) => (
              <React.Fragment key={`${part}-${idx}`}>
                {idx > 0 && <span className="meta-dot" aria-hidden="true">·</span>}
                <span className="meta-item">{part}</span>
              </React.Fragment>
            ))}
            {matchInfo && matchInfo.score > 0 && (
              <>
                <span className="meta-dot" aria-hidden="true">·</span>
                <span className="meta-match-score">{matchInfo.score}% match</span>
              </>
            )}
            {followUpState && followUpState !== 'none' && job.followUpDate && (
              <>
                <span className="meta-dot" aria-hidden="true">·</span>
                <span className={`meta-followup is-${followUpState}`}>
                  Follow-up {job.followUpDate}
                </span>
              </>
            )}
          </div>

          {matchInfo && matchInfo.matchedSkills && matchInfo.matchedSkills.length > 0 && (
            <div className="drawer-match-note">
              Matched profile skills: <strong>{matchInfo.matchedSkills.join(', ')}</strong>
            </div>
          )}

          {visibleTags.length > 0 && (
            <div className="job-tags-row" aria-label="Role skills">
              {visibleTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className="skill-tag-btn"
                  onClick={() => {
                    if (onFilterByTag) onFilterByTag(tag);
                    onClose();
                  }}
                >
                  {tag}
                </button>
              ))}
            </div>
          )}

          {isSaved && job.notes && job.notes.trim() && (
            <div className="drawer-notes-box">
              <div className="drawer-section-label">Your tracking notes</div>
              <p className="job-detail-paragraph" style={{ margin: 0 }}>{job.notes}</p>
            </div>
          )}

          <div className="drawer-description">
            {job.blocks && job.blocks.length > 0 ? (
              job.blocks.map((block, idx) => {
                if (block.type === 'heading') {
                  return (
                    <h3 className="job-detail-heading" key={idx}>
                      {block.text}
                    </h3>
                  );
                }
                if (block.type === 'li') {
                  return (
                    <p className="job-detail-bullet" key={idx}>
                      • {block.text}
                    </p>
                  );
                }
                return (
                  <p className="job-detail-paragraph" key={idx}>
                    {block.text}
                  </p>
                );
              })
            ) : job.excerpt ? (
              <p className="job-detail-paragraph">{job.excerpt}</p>
            ) : (
              <p className="job-detail-paragraph">
                No additional description was provided. Use the apply link to review full details on the company site.
              </p>
            )}
          </div>
        </div>

        <div className="drawer-footer">
          <div className="drawer-footer-left">
            <button
              type="button"
              className={`bookmark-btn${isSaved ? ' is-saved' : ''}`}
              onClick={() => onToggleSave && onToggleSave(job)}
              aria-pressed={isSaved}
            >
              <BookmarkIcon filled={isSaved} />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>

            {onDraftCoverLetter && (
              <button
                type="button"
                className="btn-secondary-action"
                onClick={() => {
                  onClose();
                  onDraftCoverLetter(job);
                }}
              >
                {job.coverLetter ? 'Open letter' : 'Draft letter'}
              </button>
            )}

            {onEditJob && isSaved && (
              <button
                type="button"
                className="btn-refresh"
                onClick={() => {
                  onClose();
                  onEditJob(job);
                }}
              >
                Edit
              </button>
            )}

            <button
              type="button"
              className="btn-refresh"
              onClick={handleCopyShareLink}
            >
              {copied ? 'Copied' : 'Share'}
            </button>

            {!isSaved && isHidden && onUnhide && (
              <button
                type="button"
                className="btn-text-subtle"
                onClick={() => {
                  onUnhide(job.id);
                  onClose();
                }}
              >
                Restore
              </button>
            )}
            {!isSaved && !isHidden && onHide && (
              <button
                type="button"
                className="btn-text-subtle"
                onClick={() => {
                  onHide(job);
                  onClose();
                }}
              >
                Hide
              </button>
            )}
          </div>

          {safeUrl && (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary-action drawer-apply-btn"
            >
              <span>Apply</span>
              <ExternalLinkIcon />
            </a>
          )}
        </div>
      </aside>
    </div>
  );
}
