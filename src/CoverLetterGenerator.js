import React, { useState, useMemo, useEffect } from 'react';
import {
  COVER_LETTER_TONES,
  draftCoverLetter,
  findMatchingSkills,
} from './coverLetterUtils';

function slugifyFileName(text) {
  return (text || 'cover-letter')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'cover-letter';
}

export default function CoverLetterGenerator({
  profile,
  jobs,
  savedJobs,
  preselectedJobId = '',
  generatedCoverLetters = [],
  onRecordCoverLetter,
  onSaveCoverLetter,
}) {
  const savedOptions = useMemo(() => (Array.isArray(savedJobs) ? savedJobs : []), [savedJobs]);
  const liveOptions = useMemo(() => {
    const savedIds = new Set(savedOptions.map((item) => item.id));
    return (Array.isArray(jobs) ? jobs : [])
      .filter((item) => !savedIds.has(item.id))
      .slice(0, 60);
  }, [jobs, savedOptions]);

  const allOptions = useMemo(() => [...savedOptions, ...liveOptions], [savedOptions, liveOptions]);

  const [selectedJobId, setSelectedJobId] = useState(() =>
    preselectedJobId || (allOptions[0] ? allOptions[0].id : '')
  );
  const [tone, setTone] = useState('professional');
  const [customNote, setCustomNote] = useState('');
  const [draft, setDraft] = useState('');
  const [isManuallyEdited, setIsManuallyEdited] = useState(false);
  const [loadedSavedFlag, setLoadedSavedFlag] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [copied, setCopied] = useState(false);

  const generatedByJobId = useMemo(() => {
    const map = new Map();
    (Array.isArray(generatedCoverLetters) ? generatedCoverLetters : []).forEach((item) => {
      if (item && typeof item.jobId === 'string' && item.content) {
        map.set(item.jobId, item);
      }
    });
    return map;
  }, [generatedCoverLetters]);

  // Respect job shortcuts triggered from job cards
  useEffect(() => {
    if (!preselectedJobId) return;
    setSelectedJobId(preselectedJobId);
    setIsManuallyEdited(false);
    setSavedFeedback(false);
    const match = allOptions.find((item) => item.id === preselectedJobId);
    const cachedDraft = generatedByJobId.get(preselectedJobId);
    if (match && match.coverLetter) {
      setDraft(match.coverLetter);
      if (match.coverLetterTone) setTone(match.coverLetterTone);
      setLoadedSavedFlag(true);
    } else if (cachedDraft) {
      setDraft(cachedDraft.content);
      if (cachedDraft.tone) setTone(cachedDraft.tone);
      setIsManuallyEdited(true);
      setLoadedSavedFlag(false);
    } else {
      setLoadedSavedFlag(false);
    }
    setTimeout(() => {
      const heading = document.getElementById('cover-letter-heading');
      if (heading && heading.scrollIntoView) {
        heading.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectedJobId]);

  // Keep selected job valid if saved/live lists finish loading after mount
  useEffect(() => {
    if (allOptions.length === 0) {
      if (selectedJobId) setSelectedJobId('');
      return;
    }
    if (!allOptions.some((item) => item.id === selectedJobId)) {
      setSelectedJobId(allOptions[0].id);
    }
  }, [allOptions, selectedJobId]);

  const selectedJob = useMemo(
    () => allOptions.find((item) => item.id === selectedJobId) || null,
    [allOptions, selectedJobId]
  );

  const matchedSkills = useMemo(
    () => (selectedJob ? findMatchingSkills(profile && profile.skillsText, selectedJob) : []),
    [profile, selectedJob]
  );

  const hasSavedLetter = Boolean(selectedJob && selectedJob.coverLetter);

  const handleGenerate = () => {
    if (!selectedJob) return;
    const text = draftCoverLetter({ profile, job: selectedJob, tone, customNote });
    setDraft(text);
    setIsManuallyEdited(false);
    setLoadedSavedFlag(false);
    setSavedFeedback(false);
  };

  // Auto-generate when user switches job or tone if they haven't hand-edited or loaded a saved draft
  useEffect(() => {
    if (!selectedJob || isManuallyEdited || loadedSavedFlag) return;
    const text = draftCoverLetter({ profile, job: selectedJob, tone, customNote });
    setDraft(text);
  }, [selectedJob, tone, profile, customNote, isManuallyEdited, loadedSavedFlag]);

  // Persist the active generated/edited cover letter per job so JSON backups include it
  useEffect(() => {
    if (!onRecordCoverLetter || !selectedJob || !draft.trim()) return;
    const timer = setTimeout(() => {
      onRecordCoverLetter({
        jobId: selectedJob.id,
        jobTitle: selectedJob.title || '',
        company: selectedJob.company || '',
        tone,
        content: draft,
        updatedAt: Date.now(),
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [onRecordCoverLetter, selectedJob, draft, tone]);

  const handleSaveToTracker = () => {
    if (!selectedJob || !draft.trim() || !onSaveCoverLetter) return;
    onSaveCoverLetter(selectedJob, draft, tone);
    if (onRecordCoverLetter) {
      onRecordCoverLetter({
        jobId: selectedJob.id,
        jobTitle: selectedJob.title || '',
        company: selectedJob.company || '',
        tone,
        content: draft,
        updatedAt: Date.now(),
      });
    }
    setLoadedSavedFlag(true);
    setIsManuallyEdited(false);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2400);
  };

  const handleCopy = () => {
    if (!draft.trim()) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(draft).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }).catch(() => undefined);
    }
  };

  const handleDownloadTxt = () => {
    if (!draft.trim()) return;
    try {
      const blob = new Blob([draft], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const base = selectedJob
        ? `cover-letter-${slugifyFileName(selectedJob.company)}-${slugifyFileName(selectedJob.title)}`
        : 'cover-letter';
      link.download = `${base}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      // Ignore download errors
    }
  };

  const wordCount = useMemo(() => {
    const cleaned = draft.trim();
    return cleaned ? cleaned.split(/\s+/).length : 0;
  }, [draft]);

  const hasProfileContent = Boolean(
    profile &&
      ((profile.fullName || '').trim() ||
        (profile.headline || '').trim() ||
        (profile.summary || '').trim() ||
        (profile.skillsText || '').trim() ||
        (Array.isArray(profile.experience) && profile.experience.length > 0))
  );

  return (
    <section className="cover-letter-panel" aria-labelledby="cover-letter-heading">
      <div className="cover-letter-header">
        <div>
          <h2 id="cover-letter-heading" className="salary-chart-title">
            Cover letter generator
          </h2>
          <p className="salary-chart-subtitle">
            Drafts a personalized letter using your profile details and any saved or live job listing.
          </p>
        </div>

        {selectedJob && (
          <div className="cover-letter-actions">
            {onSaveCoverLetter && (
              <button
                type="button"
                className="btn-primary-action"
                onClick={handleSaveToTracker}
                disabled={!draft.trim()}
              >
                {savedFeedback ? 'Saved to tracker' : hasSavedLetter ? 'Update saved letter' : 'Save to tracker'}
              </button>
            )}
            <button
              type="button"
              className="btn-secondary-action"
              onClick={handleGenerate}
            >
              {isManuallyEdited || loadedSavedFlag ? 'Regenerate draft' : 'Refresh draft'}
            </button>
            <button
              type="button"
              className="btn-refresh"
              onClick={handleCopy}
              disabled={!draft.trim()}
            >
              {copied ? 'Copied' : 'Copy letter'}
            </button>
            <button
              type="button"
              className="btn-refresh"
              onClick={handleDownloadTxt}
              disabled={!draft.trim()}
            >
              Download .txt
            </button>
          </div>
        )}
      </div>

      {allOptions.length === 0 ? (
        <div className="salary-chart-empty" style={{ marginTop: 14 }}>
          <p className="salary-chart-empty-text">
            Save a job or wait for live listings to finish loading to generate a tailored cover letter.
          </p>
        </div>
      ) : (
        <div className="cover-letter-grid">
          <div className="cover-letter-controls">
            <div className="modal-field">
              <label htmlFor="cover-letter-job" className="modal-label">
                Target job
              </label>
              <select
                id="cover-letter-job"
                className="modal-input"
                value={selectedJobId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedJobId(nextId);
                  setIsManuallyEdited(false);
                  setSavedFeedback(false);
                  const nextJob = allOptions.find((item) => item.id === nextId);
                  const cachedDraft = generatedByJobId.get(nextId);
                  if (nextJob && nextJob.coverLetter) {
                    setDraft(nextJob.coverLetter);
                    if (nextJob.coverLetterTone) setTone(nextJob.coverLetterTone);
                    setLoadedSavedFlag(true);
                  } else if (cachedDraft) {
                    setDraft(cachedDraft.content);
                    if (cachedDraft.tone) setTone(cachedDraft.tone);
                    setIsManuallyEdited(true);
                    setLoadedSavedFlag(false);
                  } else {
                    setLoadedSavedFlag(false);
                  }
                }}
              >
                {savedOptions.length > 0 && (
                  <optgroup label={`Saved & tracked jobs (${savedOptions.length})`}>
                    {savedOptions.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title} — {item.company}{item.coverLetter ? ' (letter saved)' : ''}
                      </option>
                    ))}
                  </optgroup>
                )}
                {liveOptions.length > 0 && (
                  <optgroup label="Recent live listings">
                    {liveOptions.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title} — {item.company}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>

            {selectedJob && (
              <div className="cover-letter-job-meta">
                <div className="cover-letter-job-line">
                  <strong>{selectedJob.company}</strong>
                  {selectedJob.location && (
                    <>
                      <span className="meta-dot" aria-hidden="true">·</span>
                      <span>{selectedJob.location}</span>
                    </>
                  )}
                  {selectedJob.salary && (
                    <>
                      <span className="meta-dot" aria-hidden="true">·</span>
                      <span>{selectedJob.salary}</span>
                    </>
                  )}
                </div>
                <div className="cover-letter-skill-match">
                  {matchedSkills.length > 0
                    ? `Matched skills: ${matchedSkills.join(', ')}`
                    : (profile && (profile.skillsText || '').trim())
                    ? 'No exact skill tag overlap detected — general strengths will be highlighted.'
                    : 'Add skills in your profile above to highlight direct role matches.'}
                </div>
              </div>
            )}

            <div className="modal-field">
              <div className="modal-label">Tone</div>
              <div className="density-toggle" role="group" aria-label="Cover letter tone">
                {COVER_LETTER_TONES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className={`density-btn${tone === item.value ? ' is-active' : ''}`}
                    aria-pressed={tone === item.value}
                    onClick={() => {
                      setTone(item.value);
                      setIsManuallyEdited(false);
                      setLoadedSavedFlag(false);
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="modal-field">
              <label htmlFor="cover-letter-note" className="modal-label">
                Personal note or highlight (optional)
              </label>
              <textarea
                id="cover-letter-note"
                className="modal-input profile-textarea"
                rows={3}
                value={customNote}
                onChange={(e) => {
                  setCustomNote(e.target.value);
                  setIsManuallyEdited(false);
                  setLoadedSavedFlag(false);
                }}
                placeholder="e.g. Mention why you admire their product, a shipped project metric, or timezone availability."
              />
            </div>

            {!hasProfileContent && (
              <p className="resume-file-note" style={{ marginTop: 0 }}>
                Tip: fill in your name, target role, summary, skills, or experience above to make this draft much more personal.
              </p>
            )}
          </div>

          <div className="cover-letter-output">
            <div className="cover-letter-output-head">
              <label htmlFor="cover-letter-draft" className="modal-label" style={{ margin: 0 }}>
                Editable draft
              </label>
              <span className="cover-letter-word-count">
                {wordCount} {wordCount === 1 ? 'word' : 'words'}
                {loadedSavedFlag && !isManuallyEdited ? ' · Saved in tracker' : isManuallyEdited ? ' · Edited' : ''}
              </span>
            </div>
            <textarea
              id="cover-letter-draft"
              className="modal-input cover-letter-textarea"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setIsManuallyEdited(true);
              }}
              rows={16}
              aria-label="Generated cover letter draft"
            />
          </div>
        </div>
      )}
    </section>
  );
}
