import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import useFetchJobs from './useFetchJobs';
import useLocalStorage from './useLocalStorage';
import useOnlineStatus from './useOnlineStatus';
import SearchForm from './SearchForm';
import Job from './Job';
import JobAlertModal from './JobAlertModal';
import AddJobModal from './AddJobModal';
import PWAInstallButton from './PWAInstallButton';
import SalaryDistributionChart from './SalaryDistributionChart';
import InsightsView from './InsightsView';
import SavedKanbanBoard from './SavedKanbanBoard';
import ProfileBuilder from './ProfileBuilder';
import JobDetailDrawer from './JobDetailDrawer';
import KeyboardShortcutsModal from './KeyboardShortcutsModal';
import { computeJobMatch } from './coverLetterUtils';
import {
  JOB_STATUSES,
  getTodayDateString,
  getFollowUpState,
  buildSavedJobsCsv,
  buildBackupPayload,
  buildFollowUpIcs,
  normalizeInterviewPrep,
  hasSavedProfileContent,
  parseAndValidateBackup,
  matchesMinSalary,
  parseAnnualSalaryRange,
} from './jobUtils';

const PAGE_SIZE = 20;
const MAX_RECENT_SEARCHES = 6;
const MAX_GENERATED_COVER_LETTERS = 50;

const FREQUENCY_LABELS = {
  instant: 'Instant checks',
  daily: 'Daily checks',
  weekly: 'Weekly checks',
};

const POSTED_WITHIN_MS = {
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
};

function getInitialTheme() {
  try {
    const stored = window.localStorage.getItem('github_jobs_theme_v1');
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed === 'dark' || parsed === 'light') return parsed;
    }
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Default to light
  }
  return 'light';
}

const VALID_VIEWS = new Set(['all', 'saved', 'alerts', 'insights', 'profile']);
const VALID_POSTED = new Set(['24h', '7d', '30d']);
const VALID_SORTS = new Set(['newest', 'oldest', 'salary-desc', 'match-desc', 'company']);
const VALID_MATCH = new Set(['25', '50', '75']);

function getInitialStateFromUrl() {
  const defaults = {
    keyword: '',
    location: '',
    remoteOnly: false,
    jobType: '',
    postedWithin: '',
    minSalary: '',
    sourceFilter: '',
    minMatch: '',
    sortBy: 'newest',
    view: 'all',
  };
  try {
    const params = new URLSearchParams(window.location.search);
    const posted = params.get('posted') || '';
    const sort = params.get('sort') || '';
    const match = params.get('match') || '';
    const viewParam = params.get('view') || '';

    return {
      keyword: params.get('q') || '',
      location: params.get('loc') || '',
      remoteOnly: params.get('remote') === '1',
      jobType: params.get('type') || '',
      postedWithin: VALID_POSTED.has(posted) ? posted : '',
      minSalary: params.get('salary') || '',
      sourceFilter: params.get('source') || '',
      minMatch: VALID_MATCH.has(match) ? match : '',
      sortBy: VALID_SORTS.has(sort) ? sort : 'newest',
      view: VALID_VIEWS.has(viewParam) ? viewParam : 'all',
    };
  } catch {
    return defaults;
  }
}

function formatSourceList(sources) {
  if (!Array.isArray(sources) || sources.length === 0) return '';
  if (sources.length === 1) return sources[0];
  if (sources.length === 2) return `${sources[0]} & ${sources[1]}`;
  return `${sources.slice(0, -1).join(', ')} & ${sources[sources.length - 1]}`;
}

function RefreshIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="23 4 23 10 17 10" />
      <polyline points="1 20 1 14 7 14" />
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

function matchesJobType(jobTypeField, selectedType) {
  if (!selectedType) return true;
  if (!jobTypeField || typeof jobTypeField !== 'string') return false;
  return jobTypeField.toLowerCase().includes(selectedType.toLowerCase());
}

function jobMatchesCriteria(
  job,
  keywordText,
  locationText,
  remoteOnly = false,
  jobType = '',
  postedWithin = '',
  minSalary = ''
) {
  const kw = (keywordText || '').trim().toLowerCase();
  const loc = (locationText || '').trim().toLowerCase();

  const matchesKeyword =
    !kw ||
    [job.title, job.company, job.type, job.excerpt, ...(job.tags || [])]
      .join(' ')
      .toLowerCase()
      .includes(kw);

  const matchesLocation =
    !loc ||
    job.location.toLowerCase().includes(loc) ||
    (loc === 'remote' && job.remote);

  const matchesRemote =
    !remoteOnly ||
    Boolean(job.remote) ||
    (job.location || '').toLowerCase().includes('remote') ||
    (job.type || '').toLowerCase().includes('remote');

  const matchesType = matchesJobType(job.type, jobType);

  let matchesPosted = true;
  if (postedWithin && POSTED_WITHIN_MS[postedWithin]) {
    const cutoff = Date.now() - POSTED_WITHIN_MS[postedWithin];
    matchesPosted = Boolean(job.createdAt) && job.createdAt >= cutoff;
  }

  const matchesSalary = matchesMinSalary(job.salary, minSalary);

  return (
    matchesKeyword &&
    matchesLocation &&
    matchesRemote &&
    matchesType &&
    matchesPosted &&
    matchesSalary
  );
}

function sortJobs(list, sortBy, matchById) {
  const copy = list.slice();
  if (sortBy === 'oldest') {
    copy.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  } else if (sortBy === 'salary-desc') {
    copy.sort((a, b) => {
      const aRange = parseAnnualSalaryRange(a.salary);
      const bRange = parseAnnualSalaryRange(b.salary);
      const aVal = aRange ? aRange.max : -1;
      const bVal = bRange ? bRange.max : -1;
      if (bVal !== aVal) return bVal - aVal;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  } else if (sortBy === 'match-desc') {
    copy.sort((a, b) => {
      const aMatch = matchById && matchById.get(a.id);
      const bMatch = matchById && matchById.get(b.id);
      const aScore = aMatch ? aMatch.score : 0;
      const bScore = bMatch ? bMatch.score : 0;
      if (bScore !== aScore) return bScore - aScore;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  } else if (sortBy === 'company') {
    copy.sort((a, b) => (a.company || '').localeCompare(b.company || '', undefined, { sensitivity: 'base' }));
  } else {
    copy.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }
  return copy;
}

function formatAlertLabel(alert) {
  if (alert.keyword && alert.location) {
    return `${alert.keyword} · ${alert.location}`;
  }
  return alert.keyword || alert.location || 'All jobs';
}

function SkeletonList() {
  return (
    <div className="jobs-list" aria-busy="true" aria-label="Loading jobs">
      {[0, 1, 2, 3].map((item) => (
        <div className="skeleton-card" key={item}>
          <div className="d-flex align-items-center mb-3" style={{ gap: 14 }}>
            <div className="skeleton-line" style={{ width: 44, height: 44, borderRadius: 10 }} />
            <div style={{ flex: 1 }}>
              <div className="skeleton-line mb-2" style={{ width: '55%', height: 18 }} />
              <div className="skeleton-line" style={{ width: '28%', height: 13 }} />
            </div>
          </div>
          <div className="skeleton-line mb-3" style={{ width: '42%', height: 12 }} />
          <div className="skeleton-line mb-2" style={{ width: '92%', height: 13 }} />
          <div className="skeleton-line" style={{ width: '74%', height: 13 }} />
        </div>
      ))}
    </div>
  );
}

function App() {
  const initialUrlState = useMemo(() => getInitialStateFromUrl(), []);

  const [keyword, setKeyword] = useState(initialUrlState.keyword);
  const [location, setLocation] = useState(initialUrlState.location);
  const [remoteOnly, setRemoteOnly] = useState(initialUrlState.remoteOnly);
  const [jobType, setJobType] = useState(initialUrlState.jobType);
  const [postedWithin, setPostedWithin] = useState(initialUrlState.postedWithin);
  const [minSalary, setMinSalary] = useState(initialUrlState.minSalary);
  const [sourceFilter, setSourceFilter] = useState(initialUrlState.sourceFilter);
  const [minMatch, setMinMatch] = useState(initialUrlState.minMatch);
  const [sortBy, setSortBy] = useState(initialUrlState.sortBy);
  const [showHidden, setShowHidden] = useState(false);
  const [view, setView] = useState(initialUrlState.view); // 'all' | 'saved' | 'alerts' | 'insights' | 'profile'
  const [savedStatusFilter, setSavedStatusFilter] = useState('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [alertModalOpen, setAlertModalOpen] = useState(false);
  const [addJobModalOpen, setAddJobModalOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [selectedDetailJob, setSelectedDetailJob] = useState(null);
  const [editingJob, setEditingJob] = useState(null);
  const [coverLetterTargetJobId, setCoverLetterTargetJobId] = useState('');
  const [alertNotice, setAlertNotice] = useState(null);
  const [backupNotice, setBackupNotice] = useState(null);
  const [hiddenNotice, setHiddenNotice] = useState(null);

  const [savedJobs, setSavedJobs] = useLocalStorage('github_jobs_bookmarks_v1', []);
  const [recentSearches, setRecentSearches] = useLocalStorage('github_jobs_recent_searches_v1', []);
  const [alerts, setAlerts] = useLocalStorage('github_jobs_alerts_v1', []);
  const [hiddenJobIds, setHiddenJobIds] = useLocalStorage('github_jobs_hidden_v1', []);
  const [density, setDensity] = useLocalStorage('github_jobs_density_v1', 'comfortable');
  const [savedLayout, setSavedLayout] = useLocalStorage('github_jobs_saved_layout_v1', 'list');
  const [profile, setProfile] = useLocalStorage('github_jobs_profile_v1', null);
  const [generatedCoverLetters, setGeneratedCoverLetters] = useLocalStorage(
    'github_jobs_cover_letters_v1',
    []
  );
  const [interviewPrep, setInterviewPrep] = useLocalStorage('github_jobs_interview_prep_v1', {
    practicedIds: [],
    notesById: {},
  });
  const [theme, setTheme] = useLocalStorage('github_jobs_theme_v1', getInitialTheme());

  const fileInputRef = useRef(null);
  const isOnline = useOnlineStatus();

  const { jobs, loading, error, sources, usingCache, refetch } = useFetchJobs();

  // Keep active filters and tab synced to URL query parameters for shareable links
  useEffect(() => {
    try {
      const params = new URLSearchParams();
      if (keyword.trim()) params.set('q', keyword.trim());
      if (location.trim()) params.set('loc', location.trim());
      if (remoteOnly) params.set('remote', '1');
      if (jobType) params.set('type', jobType);
      if (postedWithin) params.set('posted', postedWithin);
      if (minSalary) params.set('salary', minSalary);
      if (sourceFilter) params.set('source', sourceFilter);
      if (minMatch) params.set('match', minMatch);
      if (sortBy && sortBy !== 'newest') params.set('sort', sortBy);
      if (view && view !== 'all') params.set('view', view);

      const query = params.toString();
      const nextUrl = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
      window.history.replaceState(null, '', nextUrl);
    } catch {
      // Ignore history API restrictions
    }
  }, [keyword, location, remoteOnly, jobType, postedWithin, minSalary, sourceFilter, minMatch, sortBy, view]);

  // Global keyboard shortcuts when outside form inputs
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target;
      const tag = target && target.tagName ? target.tagName.toUpperCase() : '';
      const isEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(target && target.isContentEditable);
      if (isEditable) return;

      if (e.key === '/') {
        e.preventDefault();
        if (view === 'alerts' || view === 'insights' || view === 'profile') {
          setView('all');
        }
        setTimeout(() => {
          const input = document.getElementById('job-keyword-input');
          if (input) input.focus();
        }, 20);
      } else if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      } else if (e.key === '1') {
        setView('all');
      } else if (e.key === '2') {
        setView('saved');
      } else if (e.key === '3') {
        setView('alerts');
      } else if (e.key === '4') {
        setView('insights');
      } else if (e.key === '5') {
        setView('profile');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [view]);

  // Keep <html data-theme> and native control color-scheme synced
  useEffect(() => {
    const safeTheme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', safeTheme);
    document.documentElement.style.colorScheme = safeTheme;
  }, [theme]);

  const savedById = useMemo(() => {
    const map = new Map();
    savedJobs.forEach((job) => {
      map.set(job.id, job);
    });
    return map;
  }, [savedJobs]);

  const hiddenSet = useMemo(() => new Set(hiddenJobIds), [hiddenJobIds]);

  const availableJobTypes = useMemo(() => {
    const defaults = ['Full Time', 'Part Time', 'Contract', 'Internship', 'Freelance', 'On-site', 'Remote'];
    const found = new Set(defaults);
    [...jobs, ...savedJobs].forEach((job) => {
      if (!job.type) return;
      job.type
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)
        .forEach((part) => found.add(part));
    });
    return Array.from(found).sort((a, b) => a.localeCompare(b));
  }, [jobs, savedJobs]);

  const availableSources = useMemo(() => {
    const found = new Set();
    [...jobs, ...savedJobs].forEach((job) => {
      if (job && job.source && String(job.source).trim()) {
        found.add(String(job.source).trim());
      }
    });
    return Array.from(found).sort((a, b) => a.localeCompare(b));
  }, [jobs, savedJobs]);

  const followUpJobsCount = useMemo(
    () => savedJobs.filter((job) => Boolean(job && job.followUpDate)).length,
    [savedJobs]
  );

  const statusCounts = useMemo(() => {
    const counts = { all: savedJobs.length, saved: 0, applied: 0, interview: 0, offer: 0, rejected: 0 };
    savedJobs.forEach((job) => {
      const s = job.status && counts[job.status] !== undefined ? job.status : 'saved';
      counts[s] += 1;
    });
    return counts;
  }, [savedJobs]);

  const dueFollowUpsCount = useMemo(() => {
    return savedJobs.reduce((count, job) => {
      const st = getFollowUpState(job.followUpDate, job.status || 'saved');
      return st === 'overdue' || st === 'today' ? count + 1 : count;
    }, 0);
  }, [savedJobs]);

  const hiddenInFeedCount = useMemo(() => {
    return jobs.filter((job) => hiddenSet.has(job.id)).length;
  }, [jobs, hiddenSet]);

  const countMatchingLiveJobs = useCallback(
    (kw, loc) => jobs.filter((job) => jobMatchesCriteria(job, kw, loc, false, '', '')).length,
    [jobs]
  );

  // Check active alerts whenever live jobs finish loading or refreshing
  useEffect(() => {
    if (loading || error || usingCache || jobs.length === 0 || alerts.length === 0) return;

    const discovered = [];
    let shouldUpdateAlerts = false;

    const nextAlerts = alerts.map((alert) => {
      if (!alert.active) return alert;

      const seenSet = new Set(alert.seenJobIds || []);
      const matchingJobs = jobs.filter((job) =>
        jobMatchesCriteria(job, alert.keyword, alert.location, false, '', '')
      );
      const brandNew = matchingJobs.filter((job) => !seenSet.has(job.id));

      if (brandNew.length > 0) {
        shouldUpdateAlerts = true;
        discovered.push({ alert, count: brandNew.length });

        if (
          alert.browserNotify &&
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification(`GitHub Jobs: ${brandNew.length} new match${brandNew.length === 1 ? '' : 'es'}`, {
              body: `Alert "${formatAlertLabel(alert)}" found ${brandNew.length} new role${
                brandNew.length === 1 ? '' : 's'
              }.`,
            });
          } catch {
            // Ignore notification errors in restricted iframes
          }
        }

        return {
          ...alert,
          seenJobIds: Array.from(new Set([...Array.from(seenSet), ...matchingJobs.map((j) => j.id)])),
          lastCheckedAt: Date.now(),
        };
      }

      return alert;
    });

    if (shouldUpdateAlerts) {
      setAlerts(nextAlerts);
      const totalNew = discovered.reduce((sum, entry) => sum + entry.count, 0);
      setAlertNotice({
        totalNew,
        firstAlert: discovered[0].alert,
        label:
          discovered.length === 1
            ? formatAlertLabel(discovered[0].alert)
            : `${discovered.length} alerts`,
      });
    }
    // Intentionally react to fresh live job batches only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobs, loading, error, usingCache]);

  const handleToggleSave = (job) => {
    setSavedJobs((prev) => {
      if (prev.some((item) => item.id === job.id)) {
        return prev.filter((item) => item.id !== job.id);
      }
      return [
        {
          ...job,
          savedAt: Date.now(),
          status: job.status || 'saved',
          appliedDate: job.appliedDate || '',
          followUpDate: job.followUpDate || '',
          notes: job.notes || '',
        },
        ...prev,
      ];
    });
  };

  const handleAddManualJob = (manualJob) => {
    setSavedJobs((prev) => [manualJob, ...prev]);
    setView('saved');
    setSavedStatusFilter('all');
    setBackupNotice({
      tone: 'success',
      message: `Added "${manualJob.title}" at ${manualJob.company} to your application tracker.`,
    });
  };

  const handleOpenEditJob = (job) => {
    setEditingJob(job);
    setAddJobModalOpen(true);
  };

  const handleSaveEditedJob = (jobId, updatedJob) => {
    setSavedJobs((prev) =>
      prev.map((item) =>
        item.id === jobId ? { ...item, ...updatedJob, updatedAt: Date.now() } : item
      )
    );
    setEditingJob(null);
    setBackupNotice({
      tone: 'success',
      message: `Updated "${updatedJob.title}" at ${updatedJob.company}.`,
    });
  };

  const handleDraftCoverLetter = (job) => {
    if (!job || !job.id) return;
    setCoverLetterTargetJobId(job.id);
    setView('profile');
  };

  const handleSaveCoverLetter = (job, letterText, letterTone) => {
    if (!job || !job.id) return;
    const timestamp = Date.now();
    const alreadySaved = savedById.has(job.id);

    setSavedJobs((prev) => {
      if (prev.some((item) => item.id === job.id)) {
        return prev.map((item) =>
          item.id === job.id
            ? {
                ...item,
                coverLetter: letterText,
                coverLetterTone: letterTone,
                coverLetterUpdatedAt: timestamp,
                updatedAt: timestamp,
              }
            : item
        );
      }
      return [
        {
          ...job,
          savedAt: timestamp,
          status: job.status || 'saved',
          appliedDate: job.appliedDate || '',
          followUpDate: job.followUpDate || '',
          notes: job.notes || '',
          coverLetter: letterText,
          coverLetterTone: letterTone,
          coverLetterUpdatedAt: timestamp,
        },
        ...prev,
      ];
    });

    setBackupNotice({
      tone: 'success',
      message: alreadySaved
        ? `Updated saved cover letter for "${job.title}" at ${job.company}.`
        : `Saved "${job.title}" at ${job.company} to your tracker with your cover letter.`,
    });
  };

  const handleHideJob = (job) => {
    setHiddenJobIds((prev) => (prev.includes(job.id) ? prev : [job.id, ...prev]));
    setHiddenNotice({ id: job.id, title: job.title });
  };

  const handleUnhideJob = (jobId) => {
    setHiddenJobIds((prev) => prev.filter((id) => id !== jobId));
    setHiddenNotice((prev) => (prev && prev.id === jobId ? null : prev));
  };

  const handleRestoreAllHidden = () => {
    setHiddenJobIds([]);
    setShowHidden(false);
    setHiddenNotice(null);
  };

  const handleFilterByTag = (tag) => {
    const cleanTag = tag.trim();
    const isSame = keyword.trim().toLowerCase() === cleanTag.toLowerCase();
    setKeyword(isSame ? '' : cleanTag);
    setVisibleCount(PAGE_SIZE);
    if (view === 'alerts') setView('all');
  };

  const handleFilterByCompany = (company) => {
    const cleanCompany = (company || '').trim();
    if (!cleanCompany) return;
    setKeyword(cleanCompany);
    setVisibleCount(PAGE_SIZE);
    if (view === 'alerts') setView('all');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateTracking = (jobId, updates) => {
    setSavedJobs((prev) =>
      prev.map((item) => {
        if (item.id !== jobId) return item;
        const next = { ...item, ...updates, updatedAt: Date.now() };
        if (updates.status === 'applied' && !item.appliedDate && !updates.appliedDate) {
          next.appliedDate = getTodayDateString();
        }
        return next;
      })
    );
  };

  const handleExportCsv = () => {
    if (savedJobs.length === 0) {
      setBackupNotice({
        tone: 'error',
        message: 'Save at least one job before exporting CSV.',
      });
      return;
    }

    try {
      const csv = buildSavedJobsCsv(savedJobs);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `github-jobs-tracker-${getTodayDateString()}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setBackupNotice({
        tone: 'success',
        message: `Exported ${savedJobs.length} tracked ${savedJobs.length === 1 ? 'job' : 'jobs'} to CSV.`,
      });
    } catch {
      setBackupNotice({
        tone: 'error',
        message: 'Could not export CSV. Please try again.',
      });
    }
  };

  const handleRecordCoverLetter = useCallback(
    (entry) => {
      if (!entry || !entry.jobId || !entry.content || !entry.content.trim()) return;
      setGeneratedCoverLetters((prev) => {
        const list = Array.isArray(prev) ? prev : [];
        const existing = list.find((item) => item.jobId === entry.jobId);
        if (
          existing &&
          existing.content === entry.content &&
          existing.tone === entry.tone &&
          existing.jobTitle === entry.jobTitle &&
          existing.company === entry.company
        ) {
          return prev;
        }
        const nextEntry = {
          jobId: entry.jobId,
          jobTitle: entry.jobTitle || (existing && existing.jobTitle) || '',
          company: entry.company || (existing && existing.company) || '',
          tone: entry.tone || 'professional',
          content: entry.content,
          updatedAt: Number.isFinite(Number(entry.updatedAt)) ? Number(entry.updatedAt) : Date.now(),
        };
        return [nextEntry, ...list.filter((item) => item.jobId !== entry.jobId)]
          .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
          .slice(0, MAX_GENERATED_COVER_LETTERS);
      });
    },
    [setGeneratedCoverLetters]
  );

  const handleExportCalendar = (singleJob = null) => {
    const targetJobs = singleJob
      ? [singleJob]
      : savedJobs.filter((job) => Boolean(job && job.followUpDate));
    const ics = buildFollowUpIcs(targetJobs);
    if (!ics) {
      setBackupNotice({
        tone: 'error',
        message: 'Add a follow-up reminder date to at least one tracked job before exporting a calendar file.',
      });
      return;
    }

    try {
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = singleJob
        ? `follow-up-${String(singleJob.company || 'job').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}-${singleJob.followUpDate}.ics`
        : `github-jobs-follow-ups-${getTodayDateString()}.ics`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setBackupNotice({
        tone: 'success',
        message: singleJob
          ? `Exported calendar reminder for "${singleJob.title}" (${singleJob.followUpDate}).`
          : `Exported ${targetJobs.length} follow-up ${targetJobs.length === 1 ? 'reminder' : 'reminders'} to .ics calendar file.`,
      });
    } catch {
      setBackupNotice({
        tone: 'error',
        message: 'Could not export the calendar file. Please try again.',
      });
    }
  };

  const handleExportBackup = () => {
    const payload = buildBackupPayload({
      profile,
      savedJobs,
      generatedCoverLetters,
      interviewPrep,
      alerts,
      recentSearches,
      hiddenJobIds,
      theme,
      density,
      savedLayout,
    });

    try {
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `github-jobs-backup-${getTodayDateString()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      const parts = [];
      if (hasSavedProfileContent(profile)) {
        parts.push('your profile');
      }
      parts.push(
        `${payload.savedJobs.length} tracked ${payload.savedJobs.length === 1 ? 'job' : 'jobs'}`
      );
      parts.push(
        `${payload.coverLetters.length} cover ${payload.coverLetters.length === 1 ? 'letter' : 'letters'}`
      );
      const practicedCount = payload.interviewPrep.practicedIds.length;
      const prepNotesCount = Object.keys(payload.interviewPrep.notesById).length;
      if (practicedCount > 0 || prepNotesCount > 0) {
        parts.push(`${practicedCount} practiced Qs (${prepNotesCount} notes)`);
      }
      if (payload.alerts.length > 0) {
        parts.push(`${payload.alerts.length} ${payload.alerts.length === 1 ? 'alert' : 'alerts'}`);
      }

      setBackupNotice({
        tone: 'success',
        message: `Exported JSON backup with ${parts.join(', ')}.`,
      });
    } catch {
      setBackupNotice({
        tone: 'error',
        message: 'Could not create the backup file. Please try again.',
      });
    }
  };

  const handleTriggerImport = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleRestoreBackup = useCallback(
    (data, mode = 'merge') => {
      if (!data || typeof data !== 'object') return;
      const isReplace = mode === 'replace';

      const importedLetterByJobId = new Map();
      (Array.isArray(data.coverLetters) ? data.coverLetters : []).forEach((item) => {
        importedLetterByJobId.set(item.jobId, {
          jobId: item.jobId,
          jobTitle: typeof item.jobTitle === 'string' ? item.jobTitle : '',
          company: typeof item.company === 'string' ? item.company : '',
          tone: typeof item.tone === 'string' ? item.tone : 'professional',
          content: item.content,
          updatedAt: Number.isFinite(Number(item.updatedAt)) ? Number(item.updatedAt) : Date.now(),
        });
      });

      const incomingSaved = Array.isArray(data.savedJobs) ? data.savedJobs : [];
      const importedNotesCount = incomingSaved.filter(
        (item) => typeof item.notes === 'string' && item.notes.trim().length > 0
      ).length;

      if (data.hasValidSaved || data.coverLetters.length > 0) {
        setSavedJobs((prev) => {
          if (isReplace && data.hasValidSaved) {
            return incomingSaved
              .map((item) => {
                const matchedLetter = importedLetterByJobId.get(item.id);
                return {
                  ...item,
                  status: item.status || 'saved',
                  appliedDate: typeof item.appliedDate === 'string' ? item.appliedDate : '',
                  followUpDate: typeof item.followUpDate === 'string' ? item.followUpDate : '',
                  notes: typeof item.notes === 'string' ? item.notes : '',
                  coverLetter:
                    typeof item.coverLetter === 'string' && item.coverLetter.trim()
                      ? item.coverLetter
                      : matchedLetter
                      ? matchedLetter.content
                      : '',
                  coverLetterTone:
                    typeof item.coverLetterTone === 'string' && item.coverLetterTone
                      ? item.coverLetterTone
                      : matchedLetter
                      ? matchedLetter.tone
                      : '',
                  coverLetterUpdatedAt: Number.isFinite(Number(item.coverLetterUpdatedAt))
                    ? Number(item.coverLetterUpdatedAt)
                    : matchedLetter
                    ? matchedLetter.updatedAt
                    : undefined,
                };
              })
              .sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
          }

          const byId = new Map(prev.map((j) => [j.id, j]));
          incomingSaved.forEach((item) => {
            const existing = byId.get(item.id);
            const matchedLetter = importedLetterByJobId.get(item.id);
            byId.set(item.id, {
              ...(existing || {}),
              ...item,
              status: item.status || (existing && existing.status) || 'saved',
              appliedDate:
                typeof item.appliedDate === 'string'
                  ? item.appliedDate
                  : (existing && existing.appliedDate) || '',
              followUpDate:
                typeof item.followUpDate === 'string'
                  ? item.followUpDate
                  : (existing && existing.followUpDate) || '',
              notes:
                typeof item.notes === 'string'
                  ? item.notes
                  : (existing && existing.notes) || '',
              coverLetter:
                typeof item.coverLetter === 'string' && item.coverLetter.trim()
                  ? item.coverLetter
                  : matchedLetter
                  ? matchedLetter.content
                  : (existing && existing.coverLetter) || '',
              coverLetterTone:
                typeof item.coverLetterTone === 'string' && item.coverLetterTone
                  ? item.coverLetterTone
                  : matchedLetter
                  ? matchedLetter.tone
                  : (existing && existing.coverLetterTone) || '',
              coverLetterUpdatedAt: Number.isFinite(Number(item.coverLetterUpdatedAt))
                ? Number(item.coverLetterUpdatedAt)
                : matchedLetter
                ? matchedLetter.updatedAt
                : (existing && existing.coverLetterUpdatedAt) || undefined,
            });
          });

          if (!data.hasValidSaved) {
            data.coverLetters.forEach((letter) => {
              const existing = byId.get(letter.jobId);
              if (!existing) return;
              byId.set(letter.jobId, {
                ...existing,
                coverLetter: letter.content,
                coverLetterTone:
                  typeof letter.tone === 'string' ? letter.tone : existing.coverLetterTone || 'professional',
                coverLetterUpdatedAt: Number.isFinite(Number(letter.updatedAt))
                  ? Number(letter.updatedAt)
                  : Date.now(),
              });
            });
          }

          return Array.from(byId.values()).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
        });
      }

      if (data.hasValidCoverLetters) {
        setGeneratedCoverLetters((prev) => {
          const base = isReplace ? [] : Array.isArray(prev) ? prev : [];
          const byJobId = new Map(base.map((l) => [l.jobId, l]));
          data.coverLetters.forEach((item) => {
            const incomingAt = Number.isFinite(Number(item.updatedAt)) ? Number(item.updatedAt) : Date.now();
            const existing = byJobId.get(item.jobId);
            if (!existing || incomingAt >= (existing.updatedAt || 0)) {
              byJobId.set(item.jobId, {
                jobId: item.jobId,
                jobTitle: typeof item.jobTitle === 'string' ? item.jobTitle : (existing && existing.jobTitle) || '',
                company: typeof item.company === 'string' ? item.company : (existing && existing.company) || '',
                tone: typeof item.tone === 'string' ? item.tone : 'professional',
                content: item.content,
                updatedAt: incomingAt,
              });
            }
          });
          return Array.from(byJobId.values())
            .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
            .slice(0, MAX_GENERATED_COVER_LETTERS);
        });
      }

      if (data.hasValidAlerts) {
        setAlerts((prev) => {
          if (isReplace) {
            return data.alerts.slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
          }
          const byId = new Map(prev.map((a) => [a.id, a]));
          data.alerts.forEach((item) => byId.set(item.id, item));
          return Array.from(byId.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        });
      }

      if (data.hasValidRecent) {
        setRecentSearches((prev) => {
          if (isReplace) {
            return data.recentSearches
              .slice()
              .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
              .slice(0, MAX_RECENT_SEARCHES);
          }
          const byId = new Map(prev.map((r) => [r.id, r]));
          data.recentSearches.forEach((item) => byId.set(item.id, item));
          return Array.from(byId.values())
            .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
            .slice(0, MAX_RECENT_SEARCHES);
        });
      }

      if (data.hasValidHidden) {
        setHiddenJobIds((prev) =>
          isReplace ? Array.from(new Set(data.hiddenJobIds)) : Array.from(new Set([...prev, ...data.hiddenJobIds]))
        );
      }

      if (data.theme === 'dark' || data.theme === 'light') {
        setTheme(data.theme);
      }

      if (data.density === 'compact' || data.density === 'comfortable') {
        setDensity(data.density);
      }

      if (data.savedLayout === 'list' || data.savedLayout === 'board') {
        setSavedLayout(data.savedLayout);
      }

      if (data.hasValidProfile) {
        setProfile(data.profile);
      }

      if (data.hasValidInterviewPrep) {
        const incomingPrep = normalizeInterviewPrep(data.interviewPrep);
        setInterviewPrep((prev) => {
          if (isReplace) return incomingPrep;
          const existing = normalizeInterviewPrep(prev);
          return {
            practicedIds: Array.from(new Set([...existing.practicedIds, ...incomingPrep.practicedIds])),
            notesById: { ...existing.notesById, ...incomingPrep.notesById },
          };
        });
      }

      const summaryParts = [];
      if (data.hasValidProfile) summaryParts.push('profile');
      if (data.hasValidSaved) {
        summaryParts.push(
          `${incomingSaved.length} ${incomingSaved.length === 1 ? 'bookmark' : 'bookmarks'}${
            importedNotesCount > 0 ? ` (${importedNotesCount} with notes)` : ''
          }`
        );
      }
      if (data.coverLetters.length > 0) {
        summaryParts.push(`${data.coverLetters.length} cover ${data.coverLetters.length === 1 ? 'letter' : 'letters'}`);
      }
      if (data.hasValidInterviewPrep) {
        const pCount = data.interviewPrep.practicedIds.length;
        const nCount = Object.keys(data.interviewPrep.notesById).length;
        if (pCount > 0 || nCount > 0) {
          summaryParts.push(`${pCount} practiced Qs (${nCount} notes)`);
        }
      }
      if (data.alerts.length > 0) {
        summaryParts.push(`${data.alerts.length} ${data.alerts.length === 1 ? 'alert' : 'alerts'}`);
      }

      setBackupNotice({
        tone: 'success',
        message: `${isReplace ? 'Restored' : 'Merged'} ${summaryParts.join(', ')} from backup.`,
      });
    },
    [
      setSavedJobs,
      setGeneratedCoverLetters,
      setInterviewPrep,
      setAlerts,
      setRecentSearches,
      setHiddenJobIds,
      setTheme,
      setDensity,
      setSavedLayout,
      setProfile,
    ]
  );

  const handleImportFileChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const result = parseAndValidateBackup(String(reader.result || ''));
        handleRestoreBackup(result.data, 'merge');
      } catch (err) {
        setBackupNotice({
          tone: 'error',
          message: err && err.message ? `Import failed: ${err.message}` : 'Import failed: invalid JSON backup file.',
        });
      }
    };
    reader.onerror = () => {
      setBackupNotice({
        tone: 'error',
        message: 'Could not read the selected file. Please try again.',
      });
    };
    reader.readAsText(file);
  };

  const handleCreateAlert = ({ keyword: kw, location: loc, email, frequency, browserNotify }) => {
    const initialMatches = jobs
      .filter((job) => jobMatchesCriteria(job, kw, loc, false, '', ''))
      .map((job) => job.id);

    const newAlert = {
      id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      keyword: kw,
      location: loc,
      email,
      frequency,
      browserNotify,
      active: true,
      createdAt: Date.now(),
      lastCheckedAt: Date.now(),
      seenJobIds: initialMatches,
    };

    setAlerts((prev) => [newAlert, ...prev]);
    return newAlert;
  };

  const handleToggleAlertActive = (id) => {
    setAlerts((prev) =>
      prev.map((alert) => (alert.id === id ? { ...alert, active: !alert.active } : alert))
    );
  };

  const handleDeleteAlert = (id) => {
    setAlerts((prev) => prev.filter((alert) => alert.id !== id));
  };

  const handleViewAlertMatches = (alert) => {
    setKeyword(alert.keyword || '');
    setLocation(alert.location || '');
    setRemoteOnly(false);
    setJobType('');
    setPostedWithin('');
    setMinSalary('');
    setVisibleCount(PAGE_SIZE);
    setView('all');
    setAlertNotice(null);
  };

  const saveRecentSearch = (kw, loc) => {
    const cleanKw = kw.trim();
    const cleanLoc = loc.trim();
    if (!cleanKw && !cleanLoc) return;

    const normalizedKey = `${cleanKw.toLowerCase()}__${cleanLoc.toLowerCase()}`;
    setRecentSearches((prev) => {
      const filtered = prev.filter(
        (item) => `${item.keyword.toLowerCase()}__${item.location.toLowerCase()}` !== normalizedKey
      );
      return [
        { id: normalizedKey, keyword: cleanKw, location: cleanLoc, timestamp: Date.now() },
        ...filtered,
      ].slice(0, MAX_RECENT_SEARCHES);
    });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    saveRecentSearch(keyword, location);
    setVisibleCount(PAGE_SIZE);
    if (view === 'alerts') {
      setView('all');
    }
  };

  const handleKeywordChange = (value) => {
    setKeyword(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleLocationChange = (value) => {
    setLocation(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleRemoteOnlyChange = (value) => {
    setRemoteOnly(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleJobTypeChange = (value) => {
    setJobType(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handlePostedWithinChange = (value) => {
    setPostedWithin(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleMinSalaryChange = (value) => {
    setMinSalary(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleSourceFilterChange = (value) => {
    setSourceFilter(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleMinMatchChange = (value) => {
    setMinMatch(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleSortByChange = (value) => {
    setSortBy(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleClearFilters = () => {
    setKeyword('');
    setLocation('');
    setRemoteOnly(false);
    setJobType('');
    setPostedWithin('');
    setMinSalary('');
    setSourceFilter('');
    setMinMatch('');
    setSavedStatusFilter('all');
    setVisibleCount(PAGE_SIZE);
  };

  const handleApplyRecentSearch = (item) => {
    setKeyword(item.keyword);
    setLocation(item.location);
    setVisibleCount(PAGE_SIZE);
    setView('all');
    saveRecentSearch(item.keyword, item.location);
  };

  const handleRemoveRecentSearch = (id) => {
    setRecentSearches((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearRecentSearches = () => {
    setRecentSearches([]);
  };

  const handleBrandClick = () => {
    setView('all');
    setKeyword('');
    setLocation('');
    setRemoteOnly(false);
    setJobType('');
    setPostedWithin('');
    setMinSalary('');
    setSourceFilter('');
    setMinMatch('');
    setSortBy('newest');
    setSavedStatusFilter('all');
    setShowHidden(false);
    setVisibleCount(PAGE_SIZE);
  };

  const activeSourceList = view === 'saved' ? savedJobs : jobs;

  const hasProfileMatchInput = Boolean(
    profile && ((profile.skillsText || '').trim() || (profile.headline || '').trim())
  );

  const matchById = useMemo(() => {
    const map = new Map();
    if (!hasProfileMatchInput) return map;
    activeSourceList.forEach((job) => {
      map.set(job.id, computeJobMatch(job, profile));
    });
    return map;
  }, [activeSourceList, profile, hasProfileMatchInput]);

  const filteredJobs = useMemo(() => {
    const matchThreshold = minMatch ? Number(minMatch) : 0;
    const matched = activeSourceList.filter((job) => {
      if (view === 'all' && !showHidden && hiddenSet.has(job.id)) {
        return false;
      }
      if (view === 'saved' && savedStatusFilter !== 'all') {
        if (savedStatusFilter === 'due') {
          const fu = getFollowUpState(job.followUpDate, job.status || 'saved');
          if (fu !== 'overdue' && fu !== 'today') return false;
        } else {
          const jobStatus = job.status || 'saved';
          if (jobStatus !== savedStatusFilter) return false;
        }
      }
      if (sourceFilter && String(job.source || '').trim().toLowerCase() !== sourceFilter.toLowerCase()) {
        return false;
      }
      if (matchThreshold > 0) {
        const entry = matchById.get(job.id);
        if (!entry || entry.score < matchThreshold) return false;
      }
      return jobMatchesCriteria(job, keyword, location, remoteOnly, jobType, postedWithin, minSalary);
    });
    return sortJobs(matched, sortBy, matchById);
  }, [
    activeSourceList,
    view,
    showHidden,
    hiddenSet,
    savedStatusFilter,
    sourceFilter,
    minMatch,
    keyword,
    location,
    remoteOnly,
    jobType,
    postedWithin,
    minSalary,
    sortBy,
    matchById,
  ]);

  const displayedJobs = filteredJobs.slice(0, visibleCount);
  const hasMore = filteredJobs.length > displayedJobs.length;
  const hasActiveFilters = Boolean(
    keyword.trim() ||
      location.trim() ||
      remoteOnly ||
      jobType ||
      postedWithin ||
      minSalary ||
      sourceFilter ||
      minMatch ||
      (view === 'saved' && savedStatusFilter !== 'all')
  );
  const sourceLabel =
    sources.length > 0
      ? `${usingCache ? 'Cached from' : 'Live from'} ${formatSourceList(sources)}`
      : '';
  const isCompact = density === 'compact';
  const isKanban = view === 'saved' && savedLayout === 'board';

  return (
    <div className="app-shell">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="sr-only-input"
        onChange={handleImportFileChange}
        aria-label="Import backup JSON file"
      />

      <header className="top-bar">
        <div className="top-bar-inner">
          <button type="button" className="brand-mark" onClick={handleBrandClick}>
            GitHub Jobs
          </button>

          <nav className="top-nav" aria-label="Primary">
            <button
              type="button"
              className={`nav-tab${view === 'all' ? ' is-active' : ''}`}
              onClick={() => {
                setView('all');
                setVisibleCount(PAGE_SIZE);
              }}
            >
              All Jobs
            </button>
            <button
              type="button"
              className={`nav-tab${view === 'saved' ? ' is-active' : ''}`}
              onClick={() => {
                setView('saved');
                setVisibleCount(PAGE_SIZE);
              }}
            >
              Saved ({savedJobs.length})
            </button>
            <button
              type="button"
              className={`nav-tab${view === 'alerts' ? ' is-active' : ''}`}
              onClick={() => setView('alerts')}
            >
              Alerts ({alerts.length})
            </button>
            <button
              type="button"
              className={`nav-tab${view === 'insights' ? ' is-active' : ''}`}
              onClick={() => setView('insights')}
            >
              Insights
            </button>
            <button
              type="button"
              className={`nav-tab${view === 'profile' ? ' is-active' : ''}`}
              onClick={() => setView('profile')}
            >
              Profile
            </button>
          </nav>

          <div className="top-bar-action">
            <button
              type="button"
              className="btn-theme-toggle"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
            <button
              type="button"
              className="btn-header-alert"
              onClick={() => setAlertModalOpen(true)}
            >
              <BellIcon />
              <span>Set Job Alert</span>
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        <div className="hero-header">
          <div className="hero-header-row">
            <div>
              <h1 className="hero-title">
                {view === 'saved'
                  ? 'Application tracker & saved jobs'
                  : view === 'alerts'
                  ? 'Your job alerts'
                  : view === 'insights'
                  ? 'Market & pipeline insights'
                  : view === 'profile'
                  ? 'Profile builder & resume preview'
                  : 'Find your next engineering and remote role'}
              </h1>
              <p className="hero-subtitle">
                {view === 'saved'
                  ? savedJobs.length === 0
                    ? 'Bookmark roles or add external postings manually to track statuses, dates, follow-ups, and notes.'
                    : `${savedJobs.length} tracked ${savedJobs.length === 1 ? 'role' : 'roles'} · ${statusCounts.applied} applied · ${statusCounts.interview} interview · ${statusCounts.offer} offer${
                        dueFollowUpsCount > 0
                          ? ` · ${dueFollowUpsCount} follow-up${dueFollowUpsCount === 1 ? '' : 's'} due`
                          : ''
                      }`
                  : view === 'alerts'
                  ? alerts.length === 0
                    ? 'Create an alert to track new roles that match your target keyword or location.'
                    : `${alerts.filter((a) => a.active).length} active ${
                        alerts.filter((a) => a.active).length === 1 ? 'alert' : 'alerts'
                      } checking live listings in this browser.`
                  : view === 'insights'
                  ? `Compensation brackets, top skills, work model breakdown, and your application funnel across ${jobs.length} listings.`
                  : view === 'profile'
                  ? 'Upload your resume and organize your career details to review everything in one shareable card.'
                  : loading
                  ? 'Fetching live job listings...'
                  : `${jobs.length} ${usingCache ? 'cached' : 'live'} ${jobs.length === 1 ? 'role' : 'roles'} ready to search, sort, and curate.`}
              </p>
            </div>
            <div className="hero-header-actions">
              <button
                type="button"
                className="btn-refresh hero-export-btn"
                onClick={handleExportBackup}
                title="Export profile data, tracked jobs, notes, and cover letters as JSON backup"
              >
                <DownloadIcon />
                <span>Export backup</span>
              </button>
              <PWAInstallButton />
            </div>
          </div>
        </div>

        {(!isOnline || usingCache) && (
          <div className="offline-banner" role="status">
            <span>
              {!isOnline
                ? 'You are offline — showing cached listings and locally saved tracker data.'
                : 'Live job feeds could not be reached — showing your last cached listings.'}
            </span>
            {isOnline && (
              <button type="button" className="btn-text-subtle" onClick={refetch}>
                Retry
              </button>
            )}
          </div>
        )}

        {hiddenNotice && view === 'all' && (
          <div className="hidden-notice-banner" role="status">
            <span>
              Hidden <strong>{hiddenNotice.title}</strong> from your feed.
            </span>
            <div className="alert-banner-actions">
              <button
                type="button"
                className="btn-secondary-action"
                onClick={() => handleUnhideJob(hiddenNotice.id)}
              >
                Undo
              </button>
              <button
                type="button"
                className="btn-text-subtle"
                onClick={() => setHiddenNotice(null)}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {alertNotice && (
          <div className="alert-banner" role="status">
            <div className="alert-banner-text">
              <strong>
                {alertNotice.totalNew} new matching {alertNotice.totalNew === 1 ? 'job' : 'jobs'}
              </strong>{' '}
              discovered for {alertNotice.label}.
            </div>
            <div className="alert-banner-actions">
              <button
                type="button"
                className="btn-secondary-action"
                onClick={() => handleViewAlertMatches(alertNotice.firstAlert)}
              >
                View matches
              </button>
              <button
                type="button"
                className="btn-text-subtle"
                onClick={() => setAlertNotice(null)}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {backupNotice && (
          <div
            className={`backup-banner${backupNotice.tone === 'error' ? ' is-error' : ''}`}
            role={backupNotice.tone === 'error' ? 'alert' : 'status'}
          >
            <span>{backupNotice.message}</span>
            <button
              type="button"
              className="btn-text-subtle"
              onClick={() => setBackupNotice(null)}
            >
              Dismiss
            </button>
          </div>
        )}

        {view !== 'alerts' && view !== 'insights' && view !== 'profile' && (
          <SearchForm
            keyword={keyword}
            location={location}
            remoteOnly={remoteOnly}
            jobType={jobType}
            postedWithin={postedWithin}
            minSalary={minSalary}
            sourceFilter={sourceFilter}
            minMatch={minMatch}
            sortBy={sortBy}
            availableJobTypes={availableJobTypes}
            availableSources={availableSources}
            onKeywordChange={handleKeywordChange}
            onLocationChange={handleLocationChange}
            onRemoteOnlyChange={handleRemoteOnlyChange}
            onJobTypeChange={handleJobTypeChange}
            onPostedWithinChange={handlePostedWithinChange}
            onMinSalaryChange={handleMinSalaryChange}
            onSourceFilterChange={handleSourceFilterChange}
            onMinMatchChange={handleMinMatchChange}
            onSortByChange={handleSortByChange}
            onSubmit={handleSearchSubmit}
            onClearAll={handleClearFilters}
            recentSearches={recentSearches}
            onApplyRecentSearch={handleApplyRecentSearch}
            onRemoveRecentSearch={handleRemoveRecentSearch}
            onClearRecentSearches={handleClearRecentSearches}
          />
        )}

        {view === 'profile' && (
          <ProfileBuilder
            profile={profile}
            jobs={jobs}
            savedJobs={savedJobs}
            generatedCoverLetters={generatedCoverLetters}
            interviewPrep={interviewPrep}
            onChangeInterviewPrep={setInterviewPrep}
            preselectedJobId={coverLetterTargetJobId}
            onRecordCoverLetter={handleRecordCoverLetter}
            onSaveCoverLetter={handleSaveCoverLetter}
            onExportBackup={handleExportBackup}
            onRestoreBackup={handleRestoreBackup}
            onChangeProfile={setProfile}
            onSearchSkill={(skill) => {
              setKeyword(skill);
              setView('all');
              setVisibleCount(PAGE_SIZE);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {view === 'insights' && (
          <InsightsView
            jobs={jobs}
            savedJobs={savedJobs}
            theme={theme}
            loading={loading}
            minSalary={minSalary}
            onSelectMinSalary={handleMinSalaryChange}
            onSelectSkill={(skill) => {
              setKeyword(skill);
              setView('all');
              setVisibleCount(PAGE_SIZE);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectPipelineStage={(stage) => {
              setSavedStatusFilter(stage);
              setSavedLayout('list');
              setView('saved');
              setVisibleCount(PAGE_SIZE);
            }}
            onBrowseAll={() => {
              setView('all');
              setVisibleCount(PAGE_SIZE);
            }}
          />
        )}

        {view === 'saved' && !isKanban && savedJobs.length > 0 && (
          <div className="status-filter-bar" role="tablist" aria-label="Filter saved jobs by status">
            <button
              type="button"
              role="tab"
              aria-selected={savedStatusFilter === 'all'}
              className={`status-filter-tab${savedStatusFilter === 'all' ? ' is-active' : ''}`}
              onClick={() => {
                setSavedStatusFilter('all');
                setVisibleCount(PAGE_SIZE);
              }}
            >
              All ({statusCounts.all})
            </button>
            {JOB_STATUSES.map((option) => (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={savedStatusFilter === option.value}
                className={`status-filter-tab${savedStatusFilter === option.value ? ' is-active' : ''}`}
                onClick={() => {
                  setSavedStatusFilter(option.value);
                  setVisibleCount(PAGE_SIZE);
                }}
              >
                {option.label} ({statusCounts[option.value]})
              </button>
            ))}
            {(dueFollowUpsCount > 0 || savedStatusFilter === 'due') && (
              <button
                type="button"
                role="tab"
                aria-selected={savedStatusFilter === 'due'}
                className={`status-filter-tab status-filter-due${savedStatusFilter === 'due' ? ' is-active' : ''}`}
                onClick={() => {
                  setSavedStatusFilter('due');
                  setVisibleCount(PAGE_SIZE);
                }}
              >
                Due follow-ups ({dueFollowUpsCount})
              </button>
            )}
          </div>
        )}

        {view === 'alerts' && (
          <>
            <div className="results-toolbar">
              <div className="results-count">
                {alerts.length === 0
                  ? 'No alerts configured'
                  : `${alerts.length} saved ${alerts.length === 1 ? 'alert' : 'alerts'}`}
              </div>
              <div className="results-toolbar-actions">
                <button
                  type="button"
                  className="btn-refresh"
                  onClick={handleExportBackup}
                >
                  <DownloadIcon />
                  <span>Export JSON</span>
                </button>
                <button
                  type="button"
                  className="btn-refresh"
                  onClick={handleTriggerImport}
                >
                  <UploadIcon />
                  <span>Import JSON</span>
                </button>
                <button
                  type="button"
                  className="btn-refresh"
                  onClick={refetch}
                  disabled={loading}
                >
                  <RefreshIcon />
                  <span>{loading ? 'Checking...' : 'Check live feeds'}</span>
                </button>
              </div>
            </div>

            {alerts.length === 0 ? (
              <div className="state-panel">
                <h2 className="state-title">No job alerts yet</h2>
                <p className="state-description">
                  Set an alert with your preferred keyword or location to get notified when new matching jobs are discovered.
                </p>
                <button
                  type="button"
                  className="btn-primary-action"
                  onClick={() => setAlertModalOpen(true)}
                >
                  Set Job Alert
                </button>
              </div>
            ) : (
              <div className="alerts-list">
                {alerts.map((alert) => {
                  const matchCount = countMatchingLiveJobs(alert.keyword, alert.location);
                  return (
                    <article className="alert-item-card" key={alert.id}>
                      <div className="alert-item-main">
                        <h2 className="alert-item-title">{formatAlertLabel(alert)}</h2>
                        <div className="job-meta">
                          <span>{alert.active ? 'Active' : 'Paused'}</span>
                          <span className="meta-dot" aria-hidden="true">·</span>
                          <span>{FREQUENCY_LABELS[alert.frequency] || 'Daily checks'}</span>
                          <span className="meta-dot" aria-hidden="true">·</span>
                          <span>
                            {matchCount} live {matchCount === 1 ? 'match' : 'matches'}
                          </span>
                          {alert.email && (
                            <>
                              <span className="meta-dot" aria-hidden="true">·</span>
                              <span>{alert.email}</span>
                            </>
                          )}
                          {alert.browserNotify && (
                            <>
                              <span className="meta-dot" aria-hidden="true">·</span>
                              <span>Browser push on</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="alert-item-actions">
                        <button
                          type="button"
                          className="btn-secondary-action"
                          onClick={() => handleViewAlertMatches(alert)}
                        >
                          View matches
                        </button>
                        <button
                          type="button"
                          className="btn-refresh"
                          onClick={() => handleToggleAlertActive(alert.id)}
                        >
                          {alert.active ? 'Pause' : 'Resume'}
                        </button>
                        <button
                          type="button"
                          className="btn-text-danger"
                          onClick={() => handleDeleteAlert(alert.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        {view === 'all' && loading && <SkeletonList />}

        {view === 'all' && !loading && error && (
          <div className="state-panel" role="alert">
            <div className="state-error-label">Connection issue</div>
            <h2 className="state-title">Could not load jobs right now</h2>
            <p className="state-description">{error}</p>
            <button type="button" className="btn-primary-action" onClick={refetch}>
              Try again
            </button>
          </div>
        )}

        {((view === 'all' && !loading && !error) || view === 'saved') && (
          <>
            <div className="results-toolbar">
              <div className="results-toolbar-left">
                <div className="results-count">
                  {filteredJobs.length === 0
                    ? 'No matching roles'
                    : `Showing ${displayedJobs.length} of ${filteredJobs.length} ${
                        filteredJobs.length === 1 ? 'role' : 'roles'
                      }`}
                </div>
                {view === 'all' && sourceLabel && (
                  <span className="results-source-note">{sourceLabel}</span>
                )}
              </div>

              <div className="results-toolbar-actions">
                {view === 'saved' && (
                  <div className="density-toggle" role="group" aria-label="Tracker layout">
                    <button
                      type="button"
                      className={`density-btn${!isKanban ? ' is-active' : ''}`}
                      onClick={() => setSavedLayout('list')}
                      aria-pressed={!isKanban}
                    >
                      List
                    </button>
                    <button
                      type="button"
                      className={`density-btn${isKanban ? ' is-active' : ''}`}
                      onClick={() => setSavedLayout('board')}
                      aria-pressed={isKanban}
                    >
                      Board
                    </button>
                  </div>
                )}

                {!isKanban && (
                  <div className="density-toggle" role="group" aria-label="Card density">
                    <button
                      type="button"
                      className={`density-btn${!isCompact ? ' is-active' : ''}`}
                      onClick={() => setDensity('comfortable')}
                      aria-pressed={!isCompact}
                    >
                      Comfortable
                    </button>
                    <button
                      type="button"
                      className={`density-btn${isCompact ? ' is-active' : ''}`}
                      onClick={() => setDensity('compact')}
                      aria-pressed={isCompact}
                    >
                      Compact
                    </button>
                  </div>
                )}

                {view === 'saved' && (
                  <>
                    <button
                      type="button"
                      className="btn-inline-alert"
                      onClick={() => setAddJobModalOpen(true)}
                    >
                      <PlusIcon />
                      <span>Add job</span>
                    </button>
                    {followUpJobsCount > 0 && (
                      <button
                        type="button"
                        className="btn-refresh"
                        onClick={() => handleExportCalendar(null)}
                      >
                        <DownloadIcon />
                        <span>Export .ics</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-refresh"
                      onClick={handleExportCsv}
                      disabled={savedJobs.length === 0}
                    >
                      <DownloadIcon />
                      <span>Export CSV</span>
                    </button>
                    <button
                      type="button"
                      className="btn-refresh"
                      onClick={handleExportBackup}
                    >
                      <DownloadIcon />
                      <span>Export JSON</span>
                    </button>
                    <button
                      type="button"
                      className="btn-refresh"
                      onClick={handleTriggerImport}
                    >
                      <UploadIcon />
                      <span>Import JSON</span>
                    </button>
                  </>
                )}

                {view === 'all' && hiddenInFeedCount > 0 && (
                  <>
                    <button
                      type="button"
                      className="btn-refresh"
                      onClick={() => setShowHidden((prev) => !prev)}
                      aria-pressed={showHidden}
                    >
                      <span>{showHidden ? 'Hide dismissed' : `Show hidden (${hiddenInFeedCount})`}</span>
                    </button>
                    {showHidden && (
                      <button
                        type="button"
                        className="btn-text-subtle"
                        onClick={handleRestoreAllHidden}
                      >
                        Restore all
                      </button>
                    )}
                  </>
                )}

                {view === 'all' && (keyword.trim() || location.trim()) && (
                  <button
                    type="button"
                    className="btn-inline-alert"
                    onClick={() => setAlertModalOpen(true)}
                  >
                    <BellIcon />
                    <span>Alert me for this search</span>
                  </button>
                )}

                {view === 'all' && (
                  <button
                    type="button"
                    className="btn-refresh"
                    onClick={refetch}
                    disabled={loading}
                  >
                    <RefreshIcon />
                    <span>{loading ? 'Loading...' : 'Refresh'}</span>
                  </button>
                )}
              </div>
            </div>

            {!isKanban && ((view === 'all' && jobs.length > 0) || (view === 'saved' && savedJobs.length > 0)) && (
              <SalaryDistributionChart
                jobs={filteredJobs}
                theme={theme}
                minSalary={minSalary}
                onSelectMinSalary={handleMinSalaryChange}
                hasActiveFilters={hasActiveFilters}
                onClearFilters={handleClearFilters}
              />
            )}

            {filteredJobs.length === 0 ? (
              <div className="state-panel">
                <h2 className="state-title">
                  {view === 'saved' && !hasActiveFilters
                    ? 'No saved jobs yet'
                    : 'No jobs match your filters'}
                </h2>
                <p className="state-description">
                  {view === 'saved' && !hasActiveFilters
                    ? 'Save roles from the feed or add external postings manually to track your applications here.'
                    : 'Try broadening your filters, checking hidden jobs, or setting a job alert.'}
                </p>
                <div className="state-panel-actions">
                  {view === 'saved' && !hasActiveFilters ? (
                    <>
                      <button
                        type="button"
                        className="btn-primary-action"
                        onClick={() => setAddJobModalOpen(true)}
                      >
                        Add job manually
                      </button>
                      <button
                        type="button"
                        className="btn-secondary-action"
                        onClick={handleTriggerImport}
                      >
                        Import JSON
                      </button>
                      <button
                        type="button"
                        className="btn-secondary-action"
                        onClick={() => setView('all')}
                      >
                        Browse all jobs
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn-secondary-action"
                        onClick={handleClearFilters}
                      >
                        Clear filters
                      </button>
                      {view === 'all' && hiddenInFeedCount > 0 && !showHidden && (
                        <button
                          type="button"
                          className="btn-secondary-action"
                          onClick={() => setShowHidden(true)}
                        >
                          Show hidden ({hiddenInFeedCount})
                        </button>
                      )}
                      {view === 'all' && (
                        <button
                          type="button"
                          className="btn-primary-action"
                          onClick={() => setAlertModalOpen(true)}
                        >
                          Set Job Alert
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            ) : isKanban ? (
              <SavedKanbanBoard
                jobs={filteredJobs}
                onUpdateTracking={handleUpdateTracking}
                onToggleSave={handleToggleSave}
                onEditJob={handleOpenEditJob}
                onDraftCoverLetter={handleDraftCoverLetter}
              />
            ) : (
              <>
                <div className={`jobs-list${isCompact ? ' is-compact' : ''}`}>
                  {displayedJobs.map((job) => {
                    const savedEntry = savedById.get(job.id);
                    const jobToRender = savedEntry ? { ...job, ...savedEntry } : job;
                    return (
                      <Job
                        key={job.id}
                        job={jobToRender}
                        isSaved={Boolean(savedEntry)}
                        isHidden={hiddenSet.has(job.id)}
                        compact={isCompact}
                        activeKeyword={keyword}
                        matchInfo={hasProfileMatchInput ? matchById.get(job.id) : null}
                        onToggleSave={handleToggleSave}
                        onHide={view === 'all' ? handleHideJob : undefined}
                        onUnhide={view === 'all' ? handleUnhideJob : undefined}
                        onFilterByTag={handleFilterByTag}
                        onFilterByCompany={handleFilterByCompany}
                        onEditJob={view === 'saved' ? handleOpenEditJob : undefined}
                        onDraftCoverLetter={handleDraftCoverLetter}
                        onOpenDetails={setSelectedDetailJob}
                        onExportCalendar={view === 'saved' ? handleExportCalendar : undefined}
                        showTracker={view === 'saved'}
                        onUpdateTracking={handleUpdateTracking}
                      />
                    );
                  })}
                </div>

                {hasMore && (
                  <div className="load-more-wrap">
                    <button
                      type="button"
                      className="btn-load-more"
                      onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    >
                      Show more jobs
                    </button>
                    <span className="load-more-meta">
                      {filteredJobs.length - displayedJobs.length} more available
                    </span>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </main>

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span>GitHub Jobs</span>
          <div className="footer-actions">
            <span>Live listings from Arbeitnow, Remotive, and Jobicy</span>
            <span className="meta-dot" aria-hidden="true">·</span>
            <button type="button" className="footer-link-btn" onClick={() => setShortcutsOpen(true)}>
              Shortcuts (?)
            </button>
            <button type="button" className="footer-link-btn" onClick={handleExportCsv}>
              Export CSV
            </button>
            <button type="button" className="footer-link-btn" onClick={handleExportBackup}>
              Export JSON
            </button>
            <button type="button" className="footer-link-btn" onClick={handleTriggerImport}>
              Import JSON
            </button>
          </div>
        </div>
      </footer>

      <JobDetailDrawer
        job={
          selectedDetailJob
            ? savedById.get(selectedDetailJob.id)
              ? { ...selectedDetailJob, ...savedById.get(selectedDetailJob.id) }
              : selectedDetailJob
            : null
        }
        isSaved={Boolean(selectedDetailJob && savedById.has(selectedDetailJob.id))}
        isHidden={Boolean(selectedDetailJob && hiddenSet.has(selectedDetailJob.id))}
        matchInfo={
          selectedDetailJob && hasProfileMatchInput ? matchById.get(selectedDetailJob.id) : null
        }
        onClose={() => setSelectedDetailJob(null)}
        onToggleSave={handleToggleSave}
        onHide={handleHideJob}
        onUnhide={handleUnhideJob}
        onFilterByTag={handleFilterByTag}
        onFilterByCompany={handleFilterByCompany}
        onDraftCoverLetter={handleDraftCoverLetter}
        onEditJob={handleOpenEditJob}
      />

      <KeyboardShortcutsModal
        isOpen={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />

      <JobAlertModal
        isOpen={alertModalOpen}
        initialKeyword={keyword}
        initialLocation={location}
        matchingCount={countMatchingLiveJobs(keyword, location)}
        onCountMatches={countMatchingLiveJobs}
        onClose={() => setAlertModalOpen(false)}
        onCreateAlert={handleCreateAlert}
      />

      <AddJobModal
        isOpen={addJobModalOpen}
        editingJob={editingJob}
        onClose={() => {
          setAddJobModalOpen(false);
          setEditingJob(null);
        }}
        onAddJob={handleAddManualJob}
        onSaveEdit={handleSaveEditedJob}
      />
    </div>
  );
}

export default App;
