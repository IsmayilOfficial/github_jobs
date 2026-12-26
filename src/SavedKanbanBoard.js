import React, { useState } from 'react';
import {
  JOB_STATUSES,
  isSafeHttpUrl,
  getFollowUpState,
} from './jobUtils';

export default function SavedKanbanBoard({
  jobs,
  onUpdateTracking,
  onToggleSave,
  onEditJob,
  onDraftCoverLetter,
}) {
  const [draggedJobId, setDraggedJobId] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);

  const groupedByStatus = JOB_STATUSES.map((statusOption) => ({
    ...statusOption,
    items: jobs.filter((job) => (job.status || 'saved') === statusOption.value),
  }));

  const handleDragStart = (e, jobId) => {
    setDraggedJobId(jobId);
    e.dataTransfer.effectAllowed = 'move';
    try {
      e.dataTransfer.setData('text/plain', jobId);
    } catch {
      // Fallback uses React state
    }
  };

  const handleDragEnd = () => {
    setDraggedJobId(null);
    setDragOverColumn(null);
  };

  const handleDragOver = (e, statusValue) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== statusValue) {
      setDragOverColumn(statusValue);
    }
  };

  const handleDragLeave = (statusValue) => {
    if (dragOverColumn === statusValue) {
      setDragOverColumn(null);
    }
  };

  const handleDrop = (e, targetStatus) => {
    e.preventDefault();
    const droppedId = draggedJobId || (() => {
      try {
        return e.dataTransfer.getData('text/plain');
      } catch {
        return '';
      }
    })();

    setDraggedJobId(null);
    setDragOverColumn(null);

    if (!droppedId) return;
    const job = jobs.find((item) => item.id === droppedId);
    if (!job) return;
    const currentStatus = job.status || 'saved';
    if (currentStatus === targetStatus) return;

    onUpdateTracking(droppedId, { status: targetStatus });
  };

  return (
    <div className="kanban-board" role="region" aria-label="Application tracker board">
      {groupedByStatus.map((column) => {
        const isOver = dragOverColumn === column.value;
        return (
          <section
            key={column.value}
            className={`kanban-column${isOver ? ' is-drag-over' : ''}`}
            onDragOver={(e) => handleDragOver(e, column.value)}
            onDragLeave={() => handleDragLeave(column.value)}
            onDrop={(e) => handleDrop(e, column.value)}
            aria-label={`${column.label} column`}
          >
            <header className="kanban-column-header">
              <h2 className="kanban-column-title">{column.label}</h2>
              <span className="kanban-column-count">{column.items.length}</span>
            </header>

            <div className="kanban-column-body">
              {column.items.length === 0 ? (
                <div className="kanban-empty-slot">Drop a role here</div>
              ) : (
                column.items.map((job) => {
                  const status = job.status || 'saved';
                  const followUpState = getFollowUpState(job.followUpDate, status);
                  const safeUrl = isSafeHttpUrl(job.url) ? job.url : '';
                  const isDragging = draggedJobId === job.id;

                  return (
                    <article
                      key={job.id}
                      className={`kanban-card${isDragging ? ' is-dragging' : ''}`}
                      draggable
                      onDragStart={(e) => handleDragStart(e, job.id)}
                      onDragEnd={handleDragEnd}
                    >
                      <div className="kanban-card-top">
                        <h3 className="kanban-card-title">{job.title}</h3>
                        <p className="kanban-card-company">{job.company}</p>
                      </div>

                      {(job.salary || job.location || job.appliedDate) && (
                        <div className="kanban-card-meta">
                          {job.salary && <span>{job.salary}</span>}
                          {job.salary && job.location && <span aria-hidden="true">·</span>}
                          {job.location && <span>{job.location}</span>}
                          {job.appliedDate && (
                            <>
                              {(job.salary || job.location) && <span aria-hidden="true">·</span>}
                              <span>Applied {job.appliedDate}</span>
                            </>
                          )}
                        </div>
                      )}

                      {followUpState && (
                        <div className={`kanban-followup is-${followUpState}`}>
                          {followUpState === 'overdue'
                            ? `Overdue follow-up · ${job.followUpDate}`
                            : followUpState === 'today'
                            ? `Follow up today · ${job.followUpDate}`
                            : `Follow up · ${job.followUpDate}`}
                        </div>
                      )}

                      {job.notes && (
                        <p className="kanban-card-notes">{job.notes}</p>
                      )}

                      {job.coverLetter && (
                        <div className="kanban-letter-note">Cover letter saved</div>
                      )}

                      <div className="kanban-card-footer">
                        <select
                          className="kanban-stage-select"
                          value={status}
                          onChange={(e) =>
                            onUpdateTracking(job.id, { status: e.target.value })
                          }
                          aria-label={`Change status for ${job.title}`}
                        >
                          {JOB_STATUSES.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>

                        <div className="kanban-card-links">
                          {onEditJob && (
                            <button
                              type="button"
                              className="kanban-link-btn"
                              onClick={() => onEditJob(job)}
                              aria-label={`Edit ${job.title}`}
                            >
                              Edit
                            </button>
                          )}
                          {onDraftCoverLetter && (
                            <button
                              type="button"
                              className="kanban-link-btn"
                              onClick={() => onDraftCoverLetter(job)}
                              aria-label={`Open cover letter for ${job.title}`}
                            >
                              Letter
                            </button>
                          )}
                          {safeUrl && (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="kanban-link-btn"
                            >
                              Open
                            </a>
                          )}
                          <button
                            type="button"
                            className="kanban-remove-btn"
                            onClick={() => onToggleSave(job)}
                            aria-label={`Remove ${job.title} from tracker`}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
