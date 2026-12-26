import React, { useState, useRef, useMemo } from 'react';
import { collectCoverLettersForBackup, parseAndValidateBackup, hasSavedProfileContent, normalizeInterviewPrep } from './jobUtils';

const MAX_BACKUP_BYTES = 10 * 1024 * 1024; // 10 MB

function formatBackupDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function BackupSection({
  profile,
  savedJobs,
  generatedCoverLetters,
  interviewPrep,
  onExportBackup,
  onRestoreBackup,
}) {
  const fileInputRef = useRef(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [importError, setImportError] = useState('');
  const [pendingBackup, setPendingBackup] = useState(null); // { fileName, data, summary }
  const [restoreMode, setRestoreMode] = useState('merge'); // 'merge' | 'replace'

  const currentNotesCount = useMemo(
    () =>
      (Array.isArray(savedJobs) ? savedJobs : []).filter(
        (job) => typeof job.notes === 'string' && job.notes.trim().length > 0
      ).length,
    [savedJobs]
  );

  const backupLetterCount = useMemo(
    () => collectCoverLettersForBackup(savedJobs, generatedCoverLetters).length,
    [savedJobs, generatedCoverLetters]
  );

  const prepSummary = useMemo(() => {
    const normalized = normalizeInterviewPrep(interviewPrep);
    return {
      practiced: normalized.practicedIds.length,
      notes: Object.keys(normalized.notesById).length,
    };
  }, [interviewPrep]);

  const trackedJobsCount = Array.isArray(savedJobs) ? savedJobs.length : 0;
  const profileSaved = hasSavedProfileContent(profile);

  const readBackupFile = (file) => {
    setImportError('');
    setPendingBackup(null);
    if (!file) return;

    const lowerName = (file.name || '').toLowerCase();
    if (!lowerName.endsWith('.json') && file.type && file.type !== 'application/json') {
      setImportError('Please select a valid .json backup file.');
      return;
    }

    if (file.size > MAX_BACKUP_BYTES) {
      setImportError('Backup file is too large. Please keep files under 10 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const result = parseAndValidateBackup(String(reader.result || ''));
        setPendingBackup({
          fileName: file.name || 'backup.json',
          data: result.data,
          summary: result.summary,
        });
        setRestoreMode('merge');
      } catch (err) {
        setImportError(err && err.message ? err.message : 'Could not parse the selected backup file.');
      }
    };
    reader.onerror = () => {
      setImportError('Could not read the selected file. Please try again.');
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e) => {
    const file = e.target.files && e.target.files[0];
    readBackupFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    readBackupFile(file);
  };

  const handleCancelPending = () => {
    setPendingBackup(null);
    setImportError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleConfirmRestore = () => {
    if (!pendingBackup || !onRestoreBackup) return;
    onRestoreBackup(pendingBackup.data, restoreMode);
    setPendingBackup(null);
    setImportError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <section className="backup-panel profile-backup-bar" aria-labelledby="backup-section-heading">
      <div className="backup-panel-header">
        <div>
          <h2 id="backup-section-heading" className="salary-chart-title">
            Backup &amp; restore
          </h2>
          <p className="salary-chart-subtitle">
            {profileSaved ? 'Profile saved' : 'Profile empty'} · {trackedJobsCount} tracked{' '}
            {trackedJobsCount === 1 ? 'job' : 'jobs'} ({currentNotesCount} with notes) ·{' '}
            {backupLetterCount} cover {backupLetterCount === 1 ? 'letter' : 'letters'} ·{' '}
            {prepSummary.practiced} practiced ({prepSummary.notes} prep {prepSummary.notes === 1 ? 'note' : 'notes'})
          </p>
        </div>

        <div className="results-toolbar-actions">
          {onExportBackup && (
            <button
              type="button"
              className="btn-primary-action backup-export-btn"
              onClick={onExportBackup}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Export backup (.json)</span>
            </button>
          )}
        </div>
      </div>

      {onRestoreBackup && (
        <div className="backup-restore-body">
          <input
            ref={fileInputRef}
            id="backup-import-file"
            type="file"
            accept="application/json,.json"
            className="sr-only-input"
            onChange={handleFileChange}
            aria-label="Choose JSON backup file to restore"
          />

          <div
            className={`backup-dropzone${isDragOver ? ' is-drag-over' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
          >
            <div className="backup-dropzone-text">
              <label htmlFor="backup-import-file" className="backup-dropzone-title">
                Restore from a JSON backup file
              </label>
              <span className="backup-dropzone-hint">
                Select or drop a previously exported <code>.json</code> file to restore profile details, saved bookmarks, tracking notes, and cover letters.
              </span>
            </div>
            <button
              type="button"
              className="btn-secondary-action"
              onClick={() => {
                if (fileInputRef.current) {
                  fileInputRef.current.value = '';
                  fileInputRef.current.click();
                }
              }}
            >
              Choose backup .json
            </button>
          </div>

          {importError && (
            <div className="form-error-text" role="alert">
              {importError}
            </div>
          )}

          {pendingBackup && (
            <div className="backup-preview-box" role="region" aria-label="Backup restore preview">
              <div className="backup-preview-head">
                <div className="backup-preview-meta">
                  <div className="backup-preview-filename">{pendingBackup.fileName}</div>
                  <div className="backup-preview-sub">
                    <span>Backup v{pendingBackup.summary.version}</span>
                    {pendingBackup.summary.exportedAt && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Exported {formatBackupDate(pendingBackup.summary.exportedAt)}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="density-toggle" role="group" aria-label="Restore mode">
                  <button
                    type="button"
                    className={`density-btn${restoreMode === 'merge' ? ' is-active' : ''}`}
                    aria-pressed={restoreMode === 'merge'}
                    onClick={() => setRestoreMode('merge')}
                  >
                    Merge
                  </button>
                  <button
                    type="button"
                    className={`density-btn${restoreMode === 'replace' ? ' is-active' : ''}`}
                    aria-pressed={restoreMode === 'replace'}
                    onClick={() => setRestoreMode('replace')}
                  >
                    Replace
                  </button>
                </div>
              </div>

              <div className="backup-preview-items">
                <span>
                  Profile:{' '}
                  <strong>
                    {pendingBackup.summary.hasProfile
                      ? pendingBackup.summary.profileName || 'Included'
                      : 'Not included'}
                    {pendingBackup.summary.hasResumeFile ? ' + resume' : ''}
                  </strong>
                </span>
                <span className="meta-dot" aria-hidden="true">·</span>
                <span>
                  Bookmarks:{' '}
                  <strong>{pendingBackup.summary.savedJobsCount}</strong>
                </span>
                <span className="meta-dot" aria-hidden="true">·</span>
                <span>
                  Notes:{' '}
                  <strong>{pendingBackup.summary.notesCount}</strong>
                </span>
                <span className="meta-dot" aria-hidden="true">·</span>
                <span>
                  Cover letters:{' '}
                  <strong>{pendingBackup.summary.coverLettersCount}</strong>
                </span>
                {(pendingBackup.summary.interviewPracticedCount > 0 || pendingBackup.summary.interviewNotesCount > 0) && (
                  <>
                    <span className="meta-dot" aria-hidden="true">·</span>
                    <span>
                      Prep:{' '}
                      <strong>
                        {pendingBackup.summary.interviewPracticedCount} practiced / {pendingBackup.summary.interviewNotesCount} notes
                      </strong>
                    </span>
                  </>
                )}
                {pendingBackup.summary.alertsCount > 0 && (
                  <>
                    <span className="meta-dot" aria-hidden="true">·</span>
                    <span>
                      Alerts: <strong>{pendingBackup.summary.alertsCount}</strong>
                    </span>
                  </>
                )}
              </div>

              <div className="backup-preview-footer">
                <span className="backup-mode-note">
                  {restoreMode === 'merge'
                    ? 'Merge keeps existing bookmarks and adds or updates items from this backup.'
                    : 'Replace overwrites current profile, saved jobs, notes, and cover letters included in this file.'}
                </span>
                <div className="backup-preview-actions">
                  <button type="button" className="btn-text-subtle" onClick={handleCancelPending}>
                    Cancel
                  </button>
                  <button type="button" className="btn-primary-action" onClick={handleConfirmRestore}>
                    Restore backup
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
