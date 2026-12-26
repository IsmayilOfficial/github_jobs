import React, { useState, useRef, useEffect, useMemo } from 'react';
import { isSafeHttpUrl, collectCoverLettersForBackup } from './jobUtils';
import CoverLetterGenerator from './CoverLetterGenerator';
import InterviewQuestionGenerator from './InterviewQuestionGenerator';

const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_TEXT_PREVIEW_CHARS = 20000;
const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.txt', '.md'];

function formatFileSize(bytes) {
  const num = Number(bytes);
  if (!Number.isFinite(num) || num <= 0) return '0 KB';
  if (num >= 1024 * 1024) return `${(num / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(num / 1024))} KB`;
}

function getFileExtension(name) {
  if (!name || typeof name !== 'string') return '';
  const idx = name.lastIndexOf('.');
  return idx >= 0 ? name.slice(idx).toLowerCase() : '';
}

function getFileTypeBadge(name, mime) {
  const ext = getFileExtension(name);
  if (ext === '.pdf' || mime === 'application/pdf') return 'PDF';
  if (ext === '.docx') return 'DOCX';
  if (ext === '.doc') return 'DOC';
  if (ext === '.md') return 'MD';
  if (ext === '.txt' || (mime && mime.startsWith('text/'))) return 'TXT';
  return 'FILE';
}

function parseSkillsList(raw) {
  if (!raw || typeof raw !== 'string') return [];
  const seen = new Set();
  return raw
    .split(/[,;\n]/)
    .map((item) => item.trim())
    .filter((item) => {
      if (!item) return false;
      const key = item.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function formatUploadDate(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function createEmptyExperience() {
  return {
    id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    role: '',
    company: '',
    period: '',
    highlights: '',
  };
}

function createEmptyEducation() {
  return {
    id: `edu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    degree: '',
    school: '',
    year: '',
  };
}

function normalizeUrlForDisplay(rawUrl) {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return isSafeHttpUrl(candidate) ? candidate : '';
}

export default function ProfileBuilder({
  profile,
  jobs,
  savedJobs,
  generatedCoverLetters = [],
  preselectedJobId = '',
  onRecordCoverLetter,
  onSaveCoverLetter,
  onExportBackup,
  onImportBackup,
  onChangeProfile,
  onSearchSkill,
}) {
  const fileInputRef = useRef(null);
  const [uploadError, setUploadError] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [fileObjectUrl, setFileObjectUrl] = useState('');
  const [showDocPreview, setShowDocPreview] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const safeProfile = useMemo(
    () => ({
      fullName: '',
      headline: '',
      email: '',
      location: '',
      website: '',
      summary: '',
      skillsText: '',
      experience: [],
      education: [],
      resumeFile: null,
      ...(profile || {}),
    }),
    [profile]
  );

  // Clean up object URL when replaced or unmounted
  useEffect(() => {
    return () => {
      if (fileObjectUrl) {
        URL.revokeObjectURL(fileObjectUrl);
      }
    };
  }, [fileObjectUrl]);

  const updateField = (field, value) => {
    onChangeProfile({
      ...safeProfile,
      [field]: value,
      updatedAt: Date.now(),
    });
  };

  const processSelectedFile = (file) => {
    setUploadError('');
    if (!file) return;

    const ext = getFileExtension(file.name);
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setUploadError('Please upload a PDF, DOC, DOCX, TXT, or MD resume file.');
      return;
    }

    if (file.size > MAX_RESUME_BYTES) {
      setUploadError('File is too large. Please keep resume files under 5 MB.');
      return;
    }

    if (fileObjectUrl) {
      URL.revokeObjectURL(fileObjectUrl);
    }

    const nextObjectUrl = URL.createObjectURL(file);
    setFileObjectUrl(nextObjectUrl);

    const isTextFile = ext === '.txt' || ext === '.md' || (file.type && file.type.startsWith('text/'));

    if (isTextFile) {
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result || '').slice(0, MAX_TEXT_PREVIEW_CHARS);
        onChangeProfile({
          ...safeProfile,
          resumeFile: {
            name: file.name,
            size: file.size,
            type: file.type || 'text/plain',
            uploadedAt: Date.now(),
            textContent: text,
          },
          updatedAt: Date.now(),
        });
        setShowDocPreview(true);
      };
      reader.onerror = () => {
        setUploadError('Could not read the text file. Please try another file.');
      };
      reader.readAsText(file);
      return;
    }

    onChangeProfile({
      ...safeProfile,
      resumeFile: {
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
        uploadedAt: Date.now(),
        textContent: '',
      },
      updatedAt: Date.now(),
    });
    setShowDocPreview(ext === '.pdf' || file.type === 'application/pdf');
  };

  const handleFileInputChange = (e) => {
    const file = e.target.files && e.target.files[0];
    processSelectedFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    processSelectedFile(file);
  };

  const handleRemoveFile = () => {
    if (fileObjectUrl) {
      URL.revokeObjectURL(fileObjectUrl);
      setFileObjectUrl('');
    }
    setShowDocPreview(false);
    setUploadError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onChangeProfile({
      ...safeProfile,
      resumeFile: null,
      updatedAt: Date.now(),
    });
  };

  const handleAddExperience = () => {
    updateField('experience', [...safeProfile.experience, createEmptyExperience()]);
  };

  const handleUpdateExperience = (id, key, value) => {
    updateField(
      'experience',
      safeProfile.experience.map((item) => (item.id === id ? { ...item, [key]: value } : item))
    );
  };

  const handleRemoveExperience = (id) => {
    updateField(
      'experience',
      safeProfile.experience.filter((item) => item.id !== id)
    );
  };

  const handleAddEducation = () => {
    updateField('education', [...safeProfile.education, createEmptyEducation()]);
  };

  const handleUpdateEducation = (id, key, value) => {
    updateField(
      'education',
      safeProfile.education.map((item) => (item.id === id ? { ...item, [key]: value } : item))
    );
  };

  const handleRemoveEducation = (id) => {
    updateField(
      'education',
      safeProfile.education.filter((item) => item.id !== id)
    );
  };

  const skills = useMemo(() => parseSkillsList(safeProfile.skillsText), [safeProfile.skillsText]);
  const safeWebsite = useMemo(() => normalizeUrlForDisplay(safeProfile.website), [safeProfile.website]);

  const filledExperience = safeProfile.experience.filter(
    (item) => (item.role || '').trim() || (item.company || '').trim()
  );
  const filledEducation = safeProfile.education.filter(
    (item) => (item.degree || '').trim() || (item.school || '').trim()
  );

  const hasCareerDetails = Boolean(
    safeProfile.fullName.trim() ||
      safeProfile.headline.trim() ||
      safeProfile.email.trim() ||
      safeProfile.location.trim() ||
      safeWebsite ||
      safeProfile.summary.trim() ||
      skills.length > 0 ||
      filledExperience.length > 0 ||
      filledEducation.length > 0
  );

  const completionChecks = [
    Boolean(safeProfile.resumeFile),
    Boolean(safeProfile.fullName.trim()),
    Boolean(safeProfile.headline.trim()),
    Boolean(safeProfile.summary.trim()),
    skills.length > 0,
    filledExperience.length > 0,
    filledEducation.length > 0,
  ];
  const completionPct = Math.round(
    (completionChecks.filter(Boolean).length / completionChecks.length) * 100
  );

  const handleCopyResumeText = () => {
    const lines = [];
    if (safeProfile.fullName.trim()) lines.push(safeProfile.fullName.trim());
    if (safeProfile.headline.trim()) lines.push(safeProfile.headline.trim());

    const contact = [safeProfile.email.trim(), safeProfile.location.trim(), safeWebsite]
      .filter(Boolean)
      .join(' · ');
    if (contact) lines.push(contact);

    if (safeProfile.summary.trim()) {
      lines.push('', 'SUMMARY', safeProfile.summary.trim());
    }
    if (skills.length > 0) {
      lines.push('', 'SKILLS', skills.join(', '));
    }
    if (filledExperience.length > 0) {
      lines.push('', 'EXPERIENCE');
      filledExperience.forEach((exp) => {
        const heading = [exp.role.trim(), exp.company.trim()].filter(Boolean).join(' — ');
        lines.push(`${heading}${exp.period.trim() ? ` (${exp.period.trim()})` : ''}`);
        if (exp.highlights.trim()) lines.push(exp.highlights.trim());
      });
    }
    if (filledEducation.length > 0) {
      lines.push('', 'EDUCATION');
      filledEducation.forEach((edu) => {
        const heading = [edu.degree.trim(), edu.school.trim()].filter(Boolean).join(' — ');
        lines.push(`${heading}${edu.year.trim() ? ` (${edu.year.trim()})` : ''}`);
      });
    }

    const payload = lines.join('\n').trim();
    if (!payload) return;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(payload).then(() => {
        setCopiedSummary(true);
        setTimeout(() => setCopiedSummary(false), 2000);
      }).catch(() => undefined);
    }
  };

  const fileBadge = safeProfile.resumeFile
    ? getFileTypeBadge(safeProfile.resumeFile.name, safeProfile.resumeFile.type)
    : '';
  const isPdfFile = fileBadge === 'PDF';
  const hasStoredText = Boolean(safeProfile.resumeFile && safeProfile.resumeFile.textContent);
  const canPreviewInline = (isPdfFile && Boolean(fileObjectUrl)) || hasStoredText;

  const backupLetterCount = useMemo(
    () => collectCoverLettersForBackup(savedJobs, generatedCoverLetters).length,
    [savedJobs, generatedCoverLetters]
  );
  const trackedJobsCount = Array.isArray(savedJobs) ? savedJobs.length : 0;

  return (
    <div className="profile-page-stack">
      {(onExportBackup || onImportBackup) && (
        <div className="results-toolbar profile-backup-bar">
          <div className="results-toolbar-left">
            <span className="results-count">
              Backup includes profile · {trackedJobsCount} tracked {trackedJobsCount === 1 ? 'job' : 'jobs'} · {backupLetterCount} cover {backupLetterCount === 1 ? 'letter' : 'letters'}
            </span>
          </div>
          <div className="results-toolbar-actions">
            {onExportBackup && (
              <button
                type="button"
                className="btn-refresh"
                onClick={onExportBackup}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                <span>Export JSON backup</span>
              </button>
            )}
            {onImportBackup && (
              <button
                type="button"
                className="btn-refresh"
                onClick={onImportBackup}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
                <span>Import JSON</span>
              </button>
            )}
          </div>
        </div>
      )}

      <div className="profile-builder-grid">
      {/* Left column: Profile Builder Editor */}
      <section className="profile-editor-panel" aria-labelledby="profile-editor-heading">
        <div className="profile-section-header">
          <div>
            <h2 id="profile-editor-heading" className="salary-chart-title">
              Career details &amp; resume
            </h2>
            <p className="salary-chart-subtitle">
              Saved locally in this browser — review your live resume card on the right.
            </p>
          </div>
          <span className="profile-completion-text">{completionPct}% complete</span>
        </div>

        {/* Resume File Upload */}
        <div className="profile-fieldset">
          <div className="profile-fieldset-label">Resume file</div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx,.txt,.md,application/pdf,text/plain,text/markdown"
            className="sr-only-input"
            onChange={handleFileInputChange}
            aria-label="Upload resume file"
          />

          <div
            className={`resume-dropzone${isDragOver ? ' is-drag-over' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
          >
            {safeProfile.resumeFile ? (
              <div className="resume-dropzone-filled">
                <div className="resume-dropzone-info">
                  <div className="resume-dropzone-name">{safeProfile.resumeFile.name}</div>
                  <div className="resume-dropzone-meta">
                    <span>{fileBadge}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatFileSize(safeProfile.resumeFile.size)}</span>
                    {safeProfile.resumeFile.uploadedAt && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Uploaded {formatUploadDate(safeProfile.resumeFile.uploadedAt)}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="resume-dropzone-actions">
                  <button
                    type="button"
                    className="btn-secondary-action"
                    onClick={() => fileInputRef.current && fileInputRef.current.click()}
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    className="btn-text-danger"
                    onClick={handleRemoveFile}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <div className="resume-dropzone-empty">
                <div className="resume-dropzone-prompt">
                  Drag and drop your resume here, or browse from your device
                </div>
                <div className="resume-dropzone-hint">
                  Supports PDF, DOC, DOCX, TXT, or MD up to 5 MB
                </div>
                <button
                  type="button"
                  className="btn-primary-action"
                  onClick={() => fileInputRef.current && fileInputRef.current.click()}
                >
                  Upload resume
                </button>
              </div>
            )}
          </div>
          {uploadError && (
            <div className="form-error-text" role="alert">
              {uploadError}
            </div>
          )}
        </div>

        {/* Contact & Headline */}
        <div className="profile-fieldset">
          <div className="profile-fieldset-label">Basic information</div>
          <div className="profile-form-grid">
            <div className="modal-field">
              <label htmlFor="profile-name" className="modal-label">Full name</label>
              <input
                id="profile-name"
                type="text"
                className="modal-input"
                value={safeProfile.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                placeholder="e.g. Jordan Rivera"
              />
            </div>
            <div className="modal-field">
              <label htmlFor="profile-headline" className="modal-label">Target role / headline</label>
              <input
                id="profile-headline"
                type="text"
                className="modal-input"
                value={safeProfile.headline}
                onChange={(e) => updateField('headline', e.target.value)}
                placeholder="e.g. Senior Frontend Engineer"
              />
            </div>
            <div className="modal-field">
              <label htmlFor="profile-email" className="modal-label">Email</label>
              <input
                id="profile-email"
                type="email"
                className="modal-input"
                value={safeProfile.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div className="modal-field">
              <label htmlFor="profile-location" className="modal-label">Location</label>
              <input
                id="profile-location"
                type="text"
                className="modal-input"
                value={safeProfile.location}
                onChange={(e) => updateField('location', e.target.value)}
                placeholder="e.g. Berlin · Remote"
              />
            </div>
          </div>

          <div className="modal-field" style={{ marginTop: 12 }}>
            <label htmlFor="profile-website" className="modal-label">Portfolio, LinkedIn, or GitHub URL</label>
            <input
              id="profile-website"
              type="url"
              className="modal-input"
              value={safeProfile.website}
              onChange={(e) => updateField('website', e.target.value)}
              placeholder="https://github.com/username"
            />
          </div>
        </div>

        {/* Summary & Skills */}
        <div className="profile-fieldset">
          <div className="profile-fieldset-label">Summary &amp; skills</div>
          <div className="modal-field">
            <label htmlFor="profile-summary" className="modal-label">Professional summary</label>
            <textarea
              id="profile-summary"
              className="modal-input profile-textarea"
              rows={3}
              value={safeProfile.summary}
              onChange={(e) => updateField('summary', e.target.value)}
              placeholder="Briefly summarize your experience, focus areas, and what you want to build next."
            />
          </div>
          <div className="modal-field" style={{ marginTop: 12 }}>
            <label htmlFor="profile-skills" className="modal-label">Skills (comma-separated)</label>
            <input
              id="profile-skills"
              type="text"
              className="modal-input"
              value={safeProfile.skillsText}
              onChange={(e) => updateField('skillsText', e.target.value)}
              placeholder="React, TypeScript, Node.js, PostgreSQL, System Design"
            />
          </div>
        </div>

        {/* Experience */}
        <div className="profile-fieldset">
          <div className="profile-fieldset-head">
            <div className="profile-fieldset-label">Experience</div>
            <button
              type="button"
              className="btn-text-link"
              onClick={handleAddExperience}
            >
              + Add role
            </button>
          </div>
          {safeProfile.experience.length === 0 ? (
            <p className="profile-inline-empty">Add your recent roles to populate your resume preview.</p>
          ) : (
            <div className="profile-repeat-list">
              {safeProfile.experience.map((exp) => (
                <div className="profile-repeat-item" key={exp.id}>
                  <div className="profile-form-grid">
                    <input
                      type="text"
                      className="modal-input"
                      value={exp.role}
                      onChange={(e) => handleUpdateExperience(exp.id, 'role', e.target.value)}
                      placeholder="Job title"
                      aria-label="Role title"
                    />
                    <input
                      type="text"
                      className="modal-input"
                      value={exp.company}
                      onChange={(e) => handleUpdateExperience(exp.id, 'company', e.target.value)}
                      placeholder="Company"
                      aria-label="Company name"
                    />
                  </div>
                  <div className="profile-repeat-row">
                    <input
                      type="text"
                      className="modal-input"
                      value={exp.period}
                      onChange={(e) => handleUpdateExperience(exp.id, 'period', e.target.value)}
                      placeholder="Period (e.g. 2023 – Present)"
                      aria-label="Employment period"
                    />
                    <button
                      type="button"
                      className="btn-text-danger"
                      onClick={() => handleRemoveExperience(exp.id)}
                    >
                      Remove
                    </button>
                  </div>
                  <textarea
                    className="modal-input profile-textarea"
                    rows={2}
                    value={exp.highlights}
                    onChange={(e) => handleUpdateExperience(exp.id, 'highlights', e.target.value)}
                    placeholder="Key impact or responsibilities..."
                    aria-label="Role highlights"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Education */}
        <div className="profile-fieldset">
          <div className="profile-fieldset-head">
            <div className="profile-fieldset-label">Education</div>
            <button
              type="button"
              className="btn-text-link"
              onClick={handleAddEducation}
            >
              + Add education
            </button>
          </div>
          {safeProfile.education.length === 0 ? (
            <p className="profile-inline-empty">Optional — include degrees, bootcamps, or certifications.</p>
          ) : (
            <div className="profile-repeat-list">
              {safeProfile.education.map((edu) => (
                <div className="profile-repeat-item" key={edu.id}>
                  <div className="profile-form-grid">
                    <input
                      type="text"
                      className="modal-input"
                      value={edu.degree}
                      onChange={(e) => handleUpdateEducation(edu.id, 'degree', e.target.value)}
                      placeholder="Degree or certification"
                      aria-label="Degree or certification"
                    />
                    <input
                      type="text"
                      className="modal-input"
                      value={edu.school}
                      onChange={(e) => handleUpdateEducation(edu.id, 'school', e.target.value)}
                      placeholder="School or institution"
                      aria-label="School or institution"
                    />
                  </div>
                  <div className="profile-repeat-row">
                    <input
                      type="text"
                      className="modal-input"
                      value={edu.year}
                      onChange={(e) => handleUpdateEducation(edu.id, 'year', e.target.value)}
                      placeholder="Year (e.g. 2021)"
                      aria-label="Graduation year"
                    />
                    <button
                      type="button"
                      className="btn-text-danger"
                      onClick={() => handleRemoveEducation(edu.id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Right column: Live Resume Preview Card */}
      <aside className="resume-preview-card" aria-labelledby="resume-preview-heading">
        <div className="resume-preview-toolbar">
          <div>
            <h2 id="resume-preview-heading" className="resume-preview-label">
              Resume preview
            </h2>
            <p className="resume-preview-sub">
              {safeProfile.resumeFile || hasCareerDetails
                ? 'Live review of your uploaded file & career details'
                : 'Updates instantly as you upload or edit'}
            </p>
          </div>
          <div className="resume-preview-actions">
            {hasCareerDetails && (
              <button
                type="button"
                className="btn-refresh"
                onClick={handleCopyResumeText}
              >
                {copiedSummary ? 'Copied' : 'Copy text'}
              </button>
            )}
            {(hasCareerDetails || canPreviewInline) && (
              <button
                type="button"
                className="btn-refresh"
                onClick={() => window.print()}
              >
                Print
              </button>
            )}
          </div>
        </div>

        {/* Uploaded Document Summary & Optional Inline Viewer */}
        {safeProfile.resumeFile && (
          <div className="resume-file-strip">
            <div className="resume-file-strip-head">
              <div className="resume-file-strip-meta">
                <div className="resume-file-title">{safeProfile.resumeFile.name}</div>
                <div className="resume-dropzone-meta">
                  <span>{fileBadge}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatFileSize(safeProfile.resumeFile.size)}</span>
                  {safeProfile.resumeFile.uploadedAt && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{formatUploadDate(safeProfile.resumeFile.uploadedAt)}</span>
                    </>
                  )}
                </div>
              </div>
              <div className="resume-file-strip-actions">
                {canPreviewInline && (
                  <button
                    type="button"
                    className="btn-text-link"
                    onClick={() => setShowDocPreview((prev) => !prev)}
                  >
                    {showDocPreview ? 'Hide file' : 'Preview file'}
                  </button>
                )}
                {fileObjectUrl && (
                  <a
                    href={fileObjectUrl}
                    download={safeProfile.resumeFile.name}
                    className="btn-text-link"
                  >
                    Download
                  </a>
                )}
              </div>
            </div>

            {!canPreviewInline && !hasStoredText && (
              <p className="resume-file-note">
                {isPdfFile
                  ? 'Re-upload this PDF after refreshing to view the embedded document preview.'
                  : 'Document attached for reference. Re-upload to download after refreshing.'}
              </p>
            )}

            {showDocPreview && isPdfFile && fileObjectUrl && (
              <div className="resume-pdf-frame-wrap">
                <iframe
                  title={`Preview of ${safeProfile.resumeFile.name}`}
                  src={fileObjectUrl}
                  className="resume-pdf-frame"
                />
              </div>
            )}

            {showDocPreview && hasStoredText && (
              <pre className="resume-text-preview">{safeProfile.resumeFile.textContent}</pre>
            )}
          </div>
        )}

        {/* Formatted Career Details Sheet */}
        {!hasCareerDetails && !safeProfile.resumeFile ? (
          <div className="resume-empty-state">
            <h3 className="resume-empty-title">Your resume card will appear here</h3>
            <p className="resume-empty-desc">
              Upload a resume file or enter your name, target role, skills, and experience on the left to review everything in one clean card.
            </p>
            <button
              type="button"
              className="btn-primary-action"
              onClick={() => fileInputRef.current && fileInputRef.current.click()}
            >
              Upload resume
            </button>
          </div>
        ) : hasCareerDetails ? (
          <div className="resume-sheet">
            <header className="resume-sheet-header">
              <h3 className="resume-sheet-name">
                {safeProfile.fullName.trim() || 'Your Name'}
              </h3>
              {safeProfile.headline.trim() && (
                <div className="resume-sheet-headline">{safeProfile.headline.trim()}</div>
              )}
              {(safeProfile.email.trim() || safeProfile.location.trim() || safeWebsite) && (
                <div className="resume-sheet-contact">
                  {safeProfile.email.trim() && <span>{safeProfile.email.trim()}</span>}
                  {safeProfile.email.trim() && safeProfile.location.trim() && (
                    <span aria-hidden="true">·</span>
                  )}
                  {safeProfile.location.trim() && <span>{safeProfile.location.trim()}</span>}
                  {(safeProfile.email.trim() || safeProfile.location.trim()) && safeWebsite && (
                    <span aria-hidden="true">·</span>
                  )}
                  {safeWebsite && (
                    <a
                      href={safeWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="resume-sheet-link"
                    >
                      {safeWebsite.replace(/^https?:\/\//i, '').replace(/\/$/, '')}
                    </a>
                  )}
                </div>
              )}
            </header>

            {safeProfile.summary.trim() && (
              <div className="resume-sheet-section">
                <h4 className="resume-sheet-section-title">Summary</h4>
                <p className="resume-sheet-body">{safeProfile.summary.trim()}</p>
              </div>
            )}

            {skills.length > 0 && (
              <div className="resume-sheet-section">
                <h4 className="resume-sheet-section-title">Skills</h4>
                <div className="resume-sheet-skills">
                  {skills.map((skill, idx) => (
                    <React.Fragment key={`${skill}-${idx}`}>
                      <button
                        type="button"
                        className="resume-skill-link"
                        onClick={() => onSearchSkill && onSearchSkill(skill)}
                        title={`Search jobs for ${skill}`}
                      >
                        {skill}
                      </button>
                      {idx < skills.length - 1 && (
                        <span className="meta-dot" aria-hidden="true">·</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}

            {filledExperience.length > 0 && (
              <div className="resume-sheet-section">
                <h4 className="resume-sheet-section-title">Experience</h4>
                <div className="resume-sheet-entries">
                  {filledExperience.map((exp) => (
                    <div className="resume-sheet-entry" key={exp.id}>
                      <div className="resume-sheet-entry-head">
                        <span className="resume-sheet-entry-role">
                          {exp.role.trim() || 'Role'}
                          {exp.company.trim() ? ` · ${exp.company.trim()}` : ''}
                        </span>
                        {exp.period.trim() && (
                          <span className="resume-sheet-entry-period">{exp.period.trim()}</span>
                        )}
                      </div>
                      {exp.highlights.trim() && (
                        <p className="resume-sheet-entry-desc">{exp.highlights.trim()}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {filledEducation.length > 0 && (
              <div className="resume-sheet-section">
                <h4 className="resume-sheet-section-title">Education</h4>
                <div className="resume-sheet-entries">
                  {filledEducation.map((edu) => (
                    <div className="resume-sheet-entry" key={edu.id}>
                      <div className="resume-sheet-entry-head">
                        <span className="resume-sheet-entry-role">
                          {edu.degree.trim() || 'Program'}
                          {edu.school.trim() ? ` · ${edu.school.trim()}` : ''}
                        </span>
                        {edu.year.trim() && (
                          <span className="resume-sheet-entry-period">{edu.year.trim()}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="resume-file-note" style={{ marginTop: 12 }}>
            Add your name, headline, summary, or experience on the left to display structured career highlights below your uploaded file.
          </p>
        )}
      </aside>
      </div>

      <CoverLetterGenerator
        profile={safeProfile}
        jobs={jobs}
        savedJobs={savedJobs}
        preselectedJobId={preselectedJobId}
        generatedCoverLetters={generatedCoverLetters}
        onRecordCoverLetter={onRecordCoverLetter}
        onSaveCoverLetter={onSaveCoverLetter}
      />

      <InterviewQuestionGenerator profile={safeProfile} />
    </div>
  );
}
