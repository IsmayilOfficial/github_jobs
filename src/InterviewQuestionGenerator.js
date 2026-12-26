import React, { useState, useMemo, useEffect } from 'react';
import {
  INTERVIEW_CATEGORIES,
  generateCatTechQuestions,
  getCategoryLabel,
} from './interviewQuestionUtils';

export default function InterviewQuestionGenerator({ profile }) {
  const profileHeadline = (profile && profile.headline) || '';
  const profileSkills = (profile && profile.skillsText) || '';

  const [roleOverride, setRoleOverride] = useState(profileHeadline);
  const [category, setCategory] = useState('all');
  const [seed, setSeed] = useState(0);
  const [expandedIds, setExpandedIds] = useState({});
  const [practicedIds, setPracticedIds] = useState({});
  const [copied, setCopied] = useState(false);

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

  const practicedCount = useMemo(
    () => questions.filter((q) => Boolean(practicedIds[q.id])).length,
    [questions, practicedIds]
  );

  const toggleHint = (id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const togglePracticed = (id) => {
    setPracticedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyAll = () => {
    if (questions.length === 0) return;
    const text = questions
      .map(
        (item, idx) =>
          `${idx + 1}. [${getCategoryLabel(item.category)} · ${item.topic}] ${item.question}`
      )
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
            Common cat-tech interview questions tailored to your target role and profile skills.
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
          {practicedCount} of {questions.length} practiced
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
            const isPracticed = Boolean(practicedIds[item.id]);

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
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
