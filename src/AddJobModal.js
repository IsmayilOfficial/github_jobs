import React, { useState, useEffect, useRef } from 'react';
import { JOB_STATUSES, isSafeHttpUrl, getTodayDateString } from './jobUtils';

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

const JOB_TYPE_OPTIONS = ['Full Time', 'Part Time', 'Contract', 'Internship', 'Freelance'];

export default function AddJobModal({ isOpen, editingJob = null, onClose, onAddJob, onSaveEdit }) {
  const isEditing = Boolean(editingJob);
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('');
  const [remote, setRemote] = useState(false);
  const [type, setType] = useState('Full Time');
  const [salary, setSalary] = useState('');
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState('saved');
  const [appliedDate, setAppliedDate] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const titleInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      if (editingJob) {
        setTitle(editingJob.title || '');
        setCompany(editingJob.company || '');
        setLocation(editingJob.location || '');
        setRemote(Boolean(editingJob.remote));
        setType(editingJob.type || 'Full Time');
        setSalary(editingJob.salary || '');
        setUrl(editingJob.url || '');
        setStatus(editingJob.status || 'saved');
        setAppliedDate(editingJob.appliedDate || '');
        setFollowUpDate(editingJob.followUpDate || '');
        setNotes(editingJob.notes || '');
      } else {
        setTitle('');
        setCompany('');
        setLocation('');
        setRemote(false);
        setType('Full Time');
        setSalary('');
        setUrl('');
        setStatus('saved');
        setAppliedDate('');
        setFollowUpDate('');
        setNotes('');
      }
      setError('');

      setTimeout(() => {
        if (titleInputRef.current) {
          titleInputRef.current.focus();
        }
      }, 20);
    }
  }, [isOpen, editingJob]);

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

  const handleStatusChange = (nextStatus) => {
    setStatus(nextStatus);
    if (nextStatus === 'applied' && !appliedDate) {
      setAppliedDate(getTodayDateString());
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanCompany = company.trim();
    const cleanUrl = url.trim();

    if (!cleanTitle) {
      setError('Enter a job title.');
      return;
    }

    if (!cleanCompany) {
      setError('Enter a company name.');
      return;
    }

    if (cleanUrl && !isSafeHttpUrl(cleanUrl)) {
      setError('Enter a valid http:// or https:// URL, or leave the link blank.');
      return;
    }

    const cleanLocation = location.trim() || (remote ? 'Remote' : 'Location unspecified');
    const cleanNotes = notes.trim();

    if (isEditing && onSaveEdit) {
      const updatedJob = {
        ...editingJob,
        title: cleanTitle,
        company: cleanCompany,
        location: cleanLocation,
        remote,
        type,
        salary: salary.trim(),
        url: cleanUrl,
        status,
        appliedDate,
        followUpDate,
        notes: cleanNotes,
        updatedAt: Date.now(),
      };
      onSaveEdit(editingJob.id, updatedJob);
      onClose();
      return;
    }

    const manualJob = {
      id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: cleanTitle,
      company: cleanCompany,
      location: cleanLocation,
      remote,
      type,
      salary: salary.trim(),
      createdAt: Date.now(),
      savedAt: Date.now(),
      url: cleanUrl,
      logo: '',
      source: 'Manual',
      tags: [],
      excerpt: cleanNotes
        ? cleanNotes.length > 190
          ? cleanNotes.slice(0, 187).replace(/\s+\S*$/, '') + '...'
          : cleanNotes
        : '',
      blocks: cleanNotes ? [{ type: 'p', text: cleanNotes }] : [],
      status,
      appliedDate,
      followUpDate,
      notes: cleanNotes,
    };

    onAddJob(manualJob);
    onClose();
  };

  return (
    <div
      className="modal-overlay"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="alert-modal add-job-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-job-modal-title"
      >
        <div className="alert-modal-header">
          <div className="alert-modal-title-group">
            <div className="alert-modal-icon" aria-hidden="true">
              <PlusIcon />
            </div>
            <div>
              <h2 id="add-job-modal-title" className="alert-modal-title">
                {isEditing ? 'Edit job details' : 'Add job manually'}
              </h2>
              <p className="alert-modal-subtitle">
                {isEditing
                  ? 'Update title, compensation, link, dates, or notes for this tracked role.'
                  : 'Track a role found on a company site, LinkedIn, or referral.'}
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

        <form className="alert-modal-form" onSubmit={handleSubmit} noValidate>
          <div className="modal-field-grid">
            <div className="modal-field">
              <label htmlFor="manual-job-title" className="modal-label">
                Job title
              </label>
              <input
                ref={titleInputRef}
                id="manual-job-title"
                type="text"
                className="modal-input"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. Senior Frontend Engineer"
                required
              />
            </div>

            <div className="modal-field">
              <label htmlFor="manual-job-company" className="modal-label">
                Company
              </label>
              <input
                id="manual-job-company"
                type="text"
                className="modal-input"
                value={company}
                onChange={(e) => {
                  setCompany(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. Acme Corp"
                required
              />
            </div>
          </div>

          <div className="modal-field-grid">
            <div className="modal-field">
              <label htmlFor="manual-job-location" className="modal-label">
                Location <span className="modal-label-optional">(optional)</span>
              </label>
              <input
                id="manual-job-location"
                type="text"
                className="modal-input"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. London, UK or Remote"
              />
            </div>

            <div className="modal-field">
              <label htmlFor="manual-job-type" className="modal-label">
                Job type
              </label>
              <select
                id="manual-job-type"
                className="modal-input"
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                {JOB_TYPE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="modal-checkbox-row" htmlFor="manual-job-remote">
            <input
              id="manual-job-remote"
              type="checkbox"
              checked={remote}
              onChange={(e) => setRemote(e.target.checked)}
            />
            <span>Remote role</span>
          </label>

          <div className="modal-field-grid">
            <div className="modal-field">
              <label htmlFor="manual-job-salary" className="modal-label">
                Salary <span className="modal-label-optional">(optional)</span>
              </label>
              <input
                id="manual-job-salary"
                type="text"
                className="modal-input"
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
                placeholder="e.g. $130k - $160k"
              />
            </div>

            <div className="modal-field">
              <label htmlFor="manual-job-status" className="modal-label">
                Status
              </label>
              <select
                id="manual-job-status"
                className="modal-input"
                value={status}
                onChange={(e) => handleStatusChange(e.target.value)}
              >
                {JOB_STATUSES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="modal-field-grid">
            <div className="modal-field">
              <label htmlFor="manual-job-applied" className="modal-label">
                Applied date <span className="modal-label-optional">(optional)</span>
              </label>
              <input
                id="manual-job-applied"
                type="date"
                className="modal-input"
                value={appliedDate}
                onChange={(e) => setAppliedDate(e.target.value)}
              />
            </div>

            <div className="modal-field">
              <label htmlFor="manual-job-followup" className="modal-label">
                Follow-up reminder <span className="modal-label-optional">(optional)</span>
              </label>
              <input
                id="manual-job-followup"
                type="date"
                className="modal-input"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-field">
            <label htmlFor="manual-job-url" className="modal-label">
              Posting URL <span className="modal-label-optional">(optional)</span>
            </label>
            <input
              id="manual-job-url"
              type="url"
              className="modal-input"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (error) setError('');
              }}
              placeholder="https://company.com/careers/role"
            />
          </div>

          <div className="modal-field">
            <label htmlFor="manual-job-notes" className="modal-label">
              Private notes <span className="modal-label-optional">(optional)</span>
            </label>
            <textarea
              id="manual-job-notes"
              className="tracker-notes-input"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Referral name, role highlights, or next steps..."
            />
          </div>

          {error && (
            <p className="modal-error" role="alert">
              {error}
            </p>
          )}

          <div className="alert-modal-actions">
            <button type="button" className="btn-secondary-action" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary-action">
              {isEditing ? 'Save changes' : 'Save to tracker'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
