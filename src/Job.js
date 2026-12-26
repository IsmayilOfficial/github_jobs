import React, { useState } from 'react';
import {
  formatRelativeDate,
  getCompanyInitials,
  JOB_STATUSES,
  getStatusLabel,
  getFollowUpState,
} from './jobUtils';

function BookmarkIcon({ filled }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function ExternalLinkIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}

export default function Job({
  job,
  isSaved,
  isHidden = false,
  compact = false,
  activeKeyword = '',
  onToggleSave,
  onHide,
  onUnhide,
  onFilterByTag,
  onFilterByCompany,
  showTracker = false,
  matchInfo = null,
  onUpdateTracking,
  onEditJob,
  onDraftCoverLetter,
  onOpenDetails,
  onExportCalendar,
}) {
  const [expanded, setExpanded] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  const initials = getCompanyInitials(job.company);
  const dateLabel = formatRelativeDate(job.createdAt);
  const showLogo = Boolean(job.logo) && !logoFailed;

  const statusValue = job.status || 'saved';
  const appliedDateValue = job.appliedDate || '';
  const followUpDateValue = job.followUpDate || '';
  const notesValue = job.notes || '';
  const followUpState = isSaved ? getFollowUpState(followUpDateValue, statusValue) : null;

  const followUpLabel =
    followUpState === 'overdue'
      ? `Follow-up overdue (${followUpDateValue})`
      : followUpState === 'today'
      ? 'Follow-up due today'
      : followUpState === 'upcoming'
      ? `Follow-up ${followUpDateValue}`
      : '';

  const metaParts = [
    job.location,
    job.type,
    job.salary,
    dateLabel,
    job.source,
    isSaved && !showTracker && statusValue !== 'saved'
      ? `Status: ${getStatusLabel(statusValue)}`
      : '',
  ].filter(Boolean);

  const visibleTags = Array.isArray(job.tags)
    ? job.tags.filter((t) => typeof t === 'string' && t.trim()).slice(0, 4)
    : [];

  const normalizedKeyword = (activeKeyword || '').trim().toLowerCase();

  const handleCopyShareLink = async () => {
    let shareUrl = job.url;
    if (!shareUrl && typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('q', job.title || '');
      shareUrl = url.toString();
    }
    if (!shareUrl) return;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const tempInput = document.createElement('textarea');
        tempInput.value = shareUrl;
        tempInput.setAttribute('readonly', '');
        tempInput.style.position = 'fixed';
        tempInput.style.opacity = '0';
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article className={`job-card${compact ? ' is-compact' : ''}${isHidden ? ' is-hidden-job' : ''}`}>
      <div className="job-card-header">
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
            <h2 className="job-title">{job.title}</h2>
            {onFilterByCompany ? (
              <button
                type="button"
                className="job-company-btn"
                onClick={() => onFilterByCompany(job.company)}
                title={`Filter jobs at ${job.company}`}
              >
                {job.company}
              </button>
            ) : (
              <div className="job-company">{job.company}</div>
            )}
          </div>
        </div>

        <div className="job-card-header-actions">
          {!showTracker && isHidden && onUnhide && (
            <button
              type="button"
              className="btn-card-utility"
              onClick={() => onUnhide(job.id)}
              aria-label={`Restore ${job.title}`}
            >
              <EyeIcon />
              <span>Restore</span>
            </button>
          )}
          {!showTracker && !isHidden && onHide && (
            <button
              type="button"
              className="btn-card-utility"
              onClick={() => onHide(job)}
              aria-label={`Hide ${job.title}`}
              title="Hide this job"
            >
              <EyeOffIcon />
              <span>Hide</span>
            </button>
          )}
          <button
            type="button"
            className={`bookmark-btn${isSaved ? ' is-saved' : ''}`}
            onClick={() => onToggleSave(job)}
            aria-pressed={isSaved}
            aria-label={isSaved ? `Remove ${job.title} from saved jobs` : `Save ${job.title}`}
          >
            <BookmarkIcon filled={isSaved} />
            <span>{isSaved ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      </div>

      {metaParts.length > 0 && (
        <div className="job-meta">
          {metaParts.map((part, index) => (
            <React.Fragment key={`${part}-${index}`}>
              {index > 0 && (
                <span className="meta-dot" aria-hidden="true">
                  ·
                </span>
              )}
              <span className="meta-item">{part}</span>
            </React.Fragment>
          ))}
          {isHidden && (
            <>
              <span className="meta-dot" aria-hidden="true">
                ·
              </span>
              <span className="meta-hidden-label">Hidden</span>
            </>
          )}
          {matchInfo && matchInfo.score > 0 && (
            <>
              <span className="meta-dot" aria-hidden="true">
                ·
              </span>
              <span
                className="meta-match-score"
                title={
                  matchInfo.matchedSkills && matchInfo.matchedSkills.length > 0
                    ? `Matched skills: ${matchInfo.matchedSkills.join(', ')}`
                    : 'Matches your target role'
                }
              >
                {matchInfo.score}% match
              </span>
            </>
          )}
          {followUpLabel && (
            <>
              <span className="meta-dot" aria-hidden="true">
                ·
              </span>
              <span className={`meta-followup is-${followUpState}`}>{followUpLabel}</span>
            </>
          )}
        </div>
      )}

      {visibleTags.length > 0 && onFilterByTag && (
        <div className="job-tags-row" aria-label="Filter by skill tag">
          {visibleTags.map((tag) => {
            const isTagActive = normalizedKeyword === tag.trim().toLowerCase();
            return (
              <button
                key={tag}
                type="button"
                className={`skill-tag-btn${isTagActive ? ' is-active' : ''}`}
                onClick={() => onFilterByTag(tag)}
                aria-pressed={isTagActive}
              >
                {tag}
              </button>
            );
          })}
        </div>
      )}

      {showTracker && onUpdateTracking && (
        <div className="tracker-section" aria-label="Application tracking">
          <div className="tracker-controls-row">
            <div className="tracker-field">
              <label htmlFor={`status-${job.id}`} className="tracker-label">
                Status
              </label>
              <select
                id={`status-${job.id}`}
                className={`tracker-select status-${statusValue}`}
                value={statusValue}
                onChange={(e) => onUpdateTracking(job.id, { status: e.target.value })}
              >
                {JOB_STATUSES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="tracker-field">
              <label htmlFor={`applied-date-${job.id}`} className="tracker-label">
                Applied date
              </label>
              <input
                id={`applied-date-${job.id}`}
                type="date"
                className="tracker-date-input"
                value={appliedDateValue}
                onChange={(e) => onUpdateTracking(job.id, { appliedDate: e.target.value })}
              />
            </div>

            <div className="tracker-field">
              <label htmlFor={`followup-date-${job.id}`} className="tracker-label">
                Follow-up reminder
              </label>
              <input
                id={`followup-date-${job.id}`}
                type="date"
                className={`tracker-date-input${
                  followUpState === 'overdue'
                    ? ' is-overdue'
                    : followUpState === 'today'
                    ? ' is-today'
                    : ''
                }`}
                value={followUpDateValue}
                onChange={(e) => onUpdateTracking(job.id, { followUpDate: e.target.value })}
              />
            </div>
          </div>

          <div className="tracker-notes-field">
            <label htmlFor={`notes-${job.id}`} className="tracker-label">
              Private notes
            </label>
            <textarea
              id={`notes-${job.id}`}
              className="tracker-notes-input"
              rows={2}
              value={notesValue}
              onChange={(e) => onUpdateTracking(job.id, { notes: e.target.value })}
              placeholder="Add recruiter contacts, interview prep, salary expectations, or follow-up reminders..."
            />
          </div>

          <div className="tracker-meta-actions">
            {job.coverLetter && (
              <span className="tracker-letter-badge">Cover letter saved</span>
            )}
            <div className="tracker-meta-btns">
              {followUpDateValue && onExportCalendar && (
                <button
                  type="button"
                  className="btn-text-link"
                  onClick={() => onExportCalendar(job)}
                >
                  Add to calendar (.ics)
                </button>
              )}
              {onEditJob && (
                <button
                  type="button"
                  className="btn-text-link"
                  onClick={() => onEditJob(job)}
                >
                  Edit details
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {!expanded && job.excerpt && <p className="job-excerpt">{job.excerpt}</p>}

      {expanded && (
        <div className="job-details">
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
          ) : (
            <p className="job-detail-paragraph">
              No additional description was provided. Use the apply link to view full details on the company page.
            </p>
          )}
        </div>
      )}

      <div className="job-card-footer">
        <div className="job-footer-left">
          <button
            type="button"
            className="btn-secondary-action"
            onClick={() => {
              if (onOpenDetails) {
                onOpenDetails(job);
              } else {
                setExpanded((prev) => !prev);
              }
            }}
            aria-expanded={onOpenDetails ? undefined : expanded}
          >
            {onOpenDetails ? 'View details' : expanded ? 'Hide details' : 'View details'}
          </button>

          <button
            type="button"
            className={`btn-share-link${copied ? ' is-copied' : ''}`}
            onClick={handleCopyShareLink}
            aria-label={`Copy share link for ${job.title}`}
          >
            {copied ? <CheckIcon /> : <ShareIcon />}
            <span>{copied ? 'Copied' : 'Share'}</span>
          </button>

          {onDraftCoverLetter && (
            <button
              type="button"
              className="btn-share-link"
              onClick={() => onDraftCoverLetter(job)}
            >
              <span>{job.coverLetter ? 'Open letter' : 'Draft letter'}</span>
            </button>
          )}
        </div>

        {job.url && (
          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-apply-link"
          >
            <span>Apply</span>
            <ExternalLinkIcon />
          </a>
        )}
      </div>
    </article>
  );
}
