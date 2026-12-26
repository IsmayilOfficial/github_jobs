import React, { useState, useMemo, useEffect } from 'react';
import {
  INTERVIEW_CATEGORIES,
  generateCatTechQuestions,
  getCategoryLabel,
} from './interviewQuestionUtils';

export default function InterviewQuestionGenerator({
  profile,
  interviewPrep,
  onChangeInterviewPrep,
}) {
  const profileHeadline = (profile && profile.headline) || '';
  const profileSkills = (profile && profile.skillsText) || '';

  const [roleOverride, setRoleOverride] = useState(profileHeadline);
  const [category, setCategory] = useState('all');
  const [seed, setSeed] = useState(0);
  const [expandedIds, setExpandedIds] = useState({});
  const [openNotesIds, setOpenNotesIds] = useState({});
  const [localPracticed, setLocalPracticed] = useState([]);
  const [localNotes, setLocalNotes] = useState({});
  const [copied, setCopied] = useState(false);

  const isControlled = Boolean(onChangeInterviewPrep);
  const practicedList = isControlled
    ? Array.isArray(interviewPrep && interviewPrep.practicedIds)
      ? interviewPrep.practicedIds
      : []
    : localPracticed;
  const notesById = isControlled
    ? (interviewPrep && interviewPrep.notesById) || {}
    : localNotes;

  const practicedSet = useMemo(() => new Set(practicedList), [practicedList]);

  // Sync role input softly when profile headline changes while override matches previous or is blank
  useEffect(() => {
    if (!roleOverride.trim() && profileHeadline.trim()) {
      setRoleOverride(profileHeadline);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileHeadline]);

  const effectiveRole = roleOverride.trim() || profileHeadline.trim() || 'Software Engineer';

  const questions = useMemo(
    () =>
      generateCatTechQuestions({
        role: effectiveRole,
        skillsText: profileSkills,
        category,
        seed,
        limit: 6,
      }),
    [effectiveRole, profileSkills, category, seed]
  );

  const practicedInViewCount = useMemo(
    () => questions.filter((q) => practicedSet.has(q.id)).length,
    [questions, practicedSet]
  );
  const totalPracticedCount = practicedList.length;
  const totalNotesCount = Object.values(notesById).filter(
    (val) => typeof val === 'string' && val.trim().length > 0
  ).length;

  const toggleHint = (id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleNotes = (id) => {
    setOpenNotesIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const togglePracticed = (id) => {
    const nextList = practicedSet.has(id)
      ? practicedList.filter((item) => item !== id)
      : [...practicedList, id];

    if (isControlled) {
      onChangeInterviewPrep({
        practicedIds: nextList,
        notesById,
      });
    } else {
      setLocalPracticed(nextList);
    }
  };

  const handleNoteChange = (id, text) => {
    const nextNotes = { ...notesById };
    if (text.trim()) {
      nextNotes[id] = text;
    } else {
      delete nextNotes[id];
    }

    if (isControlled) {
      onChangeInterviewPrep({
        practicedIds: practicedList,
        notesById: nextNotes,
      });
    } else {
      setLocalNotes(nextNotes);
    }
  };

  const handleCopyAll = () => {
    if (questions.length === 0) return;
    const text = questions
      .map((item, idx) => {
        const note = notesById[item.id] && notesById[item.id].trim();
        return `${idx + 1}. [${getCategoryLabel(item.category)} · ${item.topic}] ${item.question}${
          note ? `\n   Answer notes: ${note}` : ''
        }`;
      })
      .join('\n\n');

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }).catch(() => undefined);
    }
  };

  return (
    <section className="interview-panel" aria-labelledby="interview-prep-heading">
      <div className="cover-letter-header">
        <div>
          <h2 id="interview-prep-heading" className="salary-chart-title">
            Cat-tech interview prep
          </h2>
          <p className="salary-chart-subtitle">
            Common cat-tech interview questions tailored to your role and skills — progress and answer notes save automatically.
          </p>
        </div>

        <div className="cover-letter-actions">
          <button
            type="button"
            className="btn-secondary-action"
            onClick={() => setSeed((prev) => prev + 1)}
          >
            Shuffle questions
          </button>
          <button
            type="button"
            className="btn-refresh"
            onClick={handleCopyAll}
            disabled={questions.length === 0}
          >
            {copied ? 'Copied' : 'Copy list'}
          </button>
        </div>
      </div>

      <div className="interview-controls">
        <div className="interview-role-wrap">
          <label htmlFor="interview-role-input" className="modal-label">
            Target role
          </label>
          <input
            id="interview-role-input"
            type="text"
            className="modal-input"
            value={roleOverride}
            onChange={(e) => setRoleOverride(e.target.value)}
            placeholder="e.g. Senior Frontend Engineer"
          />
        </div>

        <div className="interview-filter-wrap">
          <div className="modal-label">Focus area</div>
          <div className="density-toggle" role="group" aria-label="Interview question category">
            {INTERVIEW_CATEGORIES.map((item) => (
              <button
                key={item.value}
                type="button"
                className={`density-btn${category === item.value ? ' is-active' : ''}`}
                aria-pressed={category === item.value}
                onClick={() => setCategory(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="interview-meta-row">
        <span>
          {profileSkills.trim()
            ? `Tailored to ${effectiveRole} with your profile skills`
            : `Showing questions for ${effectiveRole} — add skills above for custom prompts`}
        </span>
        <span className="interview-progress-text">
          {practicedInViewCount} of {questions.length} shown practiced
          {totalPracticedCount > 0 ? ` · ${totalPracticedCount} total` : ''}
          {totalNotesCount > 0 ? ` · ${totalNotesCount} ${totalNotesCount === 1 ? 'note' : 'notes'} saved` : ''}
        </span>
      </div>

      {questions.length === 0 ? (
        <div className="salary-chart-empty">
          <p className="salary-chart-empty-text">
            No questions match this category yet. Switch to All to see the full set.
          </p>
        </div>
      ) : (
        <ol className="interview-list">
          {questions.map((item) => {
            const isExpanded = Boolean(expandedIds[item.id]);
            const isPracticed = practicedSet.has(item.id);
            const noteText = notesById[item.id] || '';
            const hasNote = Boolean(noteText.trim());
            const isNotesOpen = Boolean(openNotesIds[item.id]);

            return (
              <li
                key={item.id}
                className={`interview-item${isPracticed ? ' is-practiced' : ''}`}
              >
                <div className="interview-item-top">
                  <div className="interview-item-meta">
                    <span>{getCategoryLabel(item.category)}</span>
                    <span className="meta-dot" aria-hidden="true">·</span>
                    <span>{item.topic}</span>
                    {hasNote && (
                      <>
                        <span className="meta-dot" aria-hidden="true">·</span>
                        <span className="tracker-letter-badge">Notes saved</span>
                      </>
                    )}
                  </div>
                  <div className="interview-item-actions">
                    <button
                      type="button"
                      className="btn-text-link"
                      onClick={() => toggleHint(item.id)}
                      aria-expanded={isExpanded}
                    >
                      {isExpanded ? 'Hide tip' : 'Show tip'}
                    </button>
                    <button
                      type="button"
                      className="btn-text-link"
                      onClick={() => toggleNotes(item.id)}
                      aria-expanded={isNotesOpen}
                    >
                      {isNotesOpen ? 'Hide notes' : hasNote ? 'Edit notes' : 'Add notes'}
                    </button>
                    <button
                      type="button"
                      className={`interview-practice-btn${isPracticed ? ' is-active' : ''}`}
                      onClick={() => togglePracticed(item.id)}
                      aria-pressed={isPracticed}
                    >
                      {isPracticed ? 'Practiced' : 'Mark practiced'}
                    </button>
                  </div>
                </div>

                <p className="interview-question-text">{item.question}</p>

                {isExpanded && (
                  <p className="interview-tip-text">
                    <strong>What interviewers look for:</strong> {item.tip}
                  </p>
                )}

                {isNotesOpen && (
                  <div className="interview-notes-wrap">
                    <label htmlFor={`interview-note-${item.id}`} className="tracker-label">
                      Your answer notes (saved locally &amp; included in JSON backups)
                    </label>
                    <textarea
                      id={`interview-note-${item.id}`}
                      className="tracker-notes-input"
                      rows={3}
                      value={noteText}
                      onChange={(e) => handleNoteChange(item.id, e.target.value)}
                      placeholder="Jot down your STAR example, architecture trade-offs, metrics, or follow-up questions..."
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
