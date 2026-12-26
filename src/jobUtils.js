// Safely parses external HTML job descriptions into plain text paragraphs and excerpts
// without ever using dangerouslySetInnerHTML.

export function extractTextBlocks(htmlString) {
  if (!htmlString || typeof htmlString !== 'string') {
    return { excerpt: '', blocks: [] };
  }

  let doc;
  try {
    const parser = new DOMParser();
    doc = parser.parseFromString(htmlString, 'text/html');
  } catch {
    const clean = htmlString.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    return {
      excerpt: clean.slice(0, 190),
      blocks: clean ? [{ type: 'p', text: clean }] : [],
    };
  }

  // Remove non-content elements and tracking pixels
  doc.querySelectorAll('script, style, img, noscript, iframe, svg').forEach((el) => el.remove());

  const blocks = [];
  const candidates = doc.body.querySelectorAll('h1, h2, h3, h4, p, li');

  if (candidates.length > 0) {
    candidates.forEach((node) => {
      const text = (node.textContent || '').replace(/\s+/g, ' ').trim();
      if (!text) return;
      const tag = node.tagName.toLowerCase();
      if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') {
        blocks.push({ type: 'heading', text });
      } else if (tag === 'li') {
        blocks.push({ type: 'li', text });
      } else {
        blocks.push({ type: 'p', text });
      }
    });
  } else {
    const rawText = (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
    if (rawText) {
      blocks.push({ type: 'p', text: rawText });
    }
  }

  const fullText = blocks
    .filter((b) => b.type !== 'heading')
    .map((b) => b.text)
    .join(' ')
    .trim();

  const excerptSource = fullText || (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
  const excerpt =
    excerptSource.length > 190
      ? excerptSource.slice(0, 187).replace(/\s+\S*$/, '') + '...'
      : excerptSource;

  return { excerpt, blocks };
}

export function isSafeHttpUrl(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function formatJobType(rawType) {
  if (!rawType || typeof rawType !== 'string') return '';
  return rawType
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function formatRelativeDate(timestamp) {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';

  const diffMs = Date.now() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return '1d ago';
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function getCompanyInitials(company) {
  if (!company || typeof company !== 'string') return 'JB';
  const cleaned = company.trim().split(/\s+/).filter(Boolean);
  if (cleaned.length === 1) {
    return cleaned[0].slice(0, 2).toUpperCase();
  }
  return (cleaned[0][0] + cleaned[1][0]).toUpperCase();
}

export const JOB_STATUSES = [
  { value: 'saved', label: 'Saved' },
  { value: 'applied', label: 'Applied' },
  { value: 'interview', label: 'Interview' },
  { value: 'offer', label: 'Offer' },
  { value: 'rejected', label: 'Rejected' },
];

export function getStatusLabel(statusValue) {
  const match = JOB_STATUSES.find((item) => item.value === statusValue);
  return match ? match.label : 'Saved';
}

export function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getFollowUpState(followUpDate, status) {
  if (!followUpDate || status === 'rejected' || status === 'offer') return null;
  const today = getTodayDateString();
  if (followUpDate < today) return 'overdue';
  if (followUpDate === today) return 'today';
  return 'upcoming';
}

function escapeCsvCell(rawValue) {
  const str = rawValue == null ? '' : String(rawValue);
  // Prefix formula-triggering leading chars to protect spreadsheet apps
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function buildSavedJobsCsv(savedJobs) {
  const headers = [
    'Title',
    'Company',
    'Location',
    'Type',
    'Salary',
    'Source',
    'Status',
    'Applied Date',
    'Follow-Up Date',
    'Posted Date',
    'URL',
    'Notes',
  ];

  const rows = savedJobs.map((job) => {
    const postedDate =
      job.createdAt && !Number.isNaN(new Date(job.createdAt).getTime())
        ? new Date(job.createdAt).toISOString().slice(0, 10)
        : '';

    return [
      job.title || '',
      job.company || '',
      job.location || '',
      job.type || '',
      job.salary || '',
      job.source || '',
      getStatusLabel(job.status || 'saved'),
      job.appliedDate || '',
      job.followUpDate || '',
      postedDate,
      job.url || '',
      job.notes || '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

const HOURS_PER_YEAR = 2080;
const MONTHS_PER_YEAR = 12;
const DAYS_PER_YEAR = 260;

export function parseAnnualSalaryRange(salaryStr) {
  if (!salaryStr || typeof salaryStr !== 'string') return null;

  const trimmed = salaryStr.trim();
  if (!trimmed) return null;

  let annualMultiplier = 1;
  if (/(\/\s*h(?:r|rs|our|ours)?\b|\bper\s+hour\b|\bhourly\b)/i.test(trimmed)) {
    annualMultiplier = HOURS_PER_YEAR;
  } else if (/(\/\s*mo(?:nth|nths)?\b|\bper\s+month\b|\bmonthly\b)/i.test(trimmed)) {
    annualMultiplier = MONTHS_PER_YEAR;
  } else if (/(\/\s*d(?:ay|ays)?\b|\bper\s+day\b|\bdaily\b)/i.test(trimmed)) {
    annualMultiplier = DAYS_PER_YEAR;
  }

  const numberPattern = /(\d{1,3}(?:[,\s]\d{3})+|\d+(?:[.,]\d+)?)\s*(k)?/gi;
  const rawTokens = [];
  let match;
  while ((match = numberPattern.exec(trimmed)) !== null) {
    const rawNum = match[1];
    const hasK = Boolean(match[2]);

    let normalized;
    if (/^\d{1,3}(?:[,\s]\d{3})+$/.test(rawNum)) {
      normalized = rawNum.replace(/[,\s]/g, '');
    } else {
      normalized = rawNum.replace(',', '.');
    }

    const numeric = parseFloat(normalized);
    if (!Number.isFinite(numeric) || numeric <= 0) continue;

    rawTokens.push({ value: numeric, hasK });
  }

  if (rawTokens.length === 0) return null;

  const anyHasK = rawTokens.some((token) => token.hasK);
  const values = rawTokens
    .map((token) => {
      let amount = token.value;
      if (token.hasK) {
        amount *= 1000;
      } else if (annualMultiplier === 1 && anyHasK && amount < 1000) {
        amount *= 1000;
      }
      return Math.round(amount * annualMultiplier);
    })
    .filter((amount) => amount >= 5000 && amount <= 10000000);

  if (values.length === 0) return null;

  return {
    min: Math.min(...values),
    max: Math.max(...values),
  };
}

export function matchesMinSalary(salaryStr, minSalaryFilter) {
  if (!minSalaryFilter) return true;
  if (minSalaryFilter === 'disclosed') {
    return Boolean(salaryStr && String(salaryStr).trim());
  }

  const threshold = Number(minSalaryFilter);
  if (!Number.isFinite(threshold) || threshold <= 0) return true;

  const parsed = parseAnnualSalaryRange(salaryStr);
  if (!parsed) return false;
  return parsed.max >= threshold;
}

export const SALARY_BUCKETS = [
  { key: 'under-50k', label: '< $50k', fullLabel: 'Under $50k / yr', min: 0, max: 50000, filterValue: '' },
  { key: '50k-75k', label: '$50k–75k', fullLabel: '$50k – $75k / yr', min: 50000, max: 75000, filterValue: '50000' },
  { key: '75k-100k', label: '$75k–100k', fullLabel: '$75k – $100k / yr', min: 75000, max: 100000, filterValue: '75000' },
  { key: '100k-125k', label: '$100k–125k', fullLabel: '$100k – $125k / yr', min: 100000, max: 125000, filterValue: '100000' },
  { key: '125k-150k', label: '$125k–150k', fullLabel: '$125k – $150k / yr', min: 125000, max: 150000, filterValue: '125000' },
  { key: '150k-plus', label: '$150k+', fullLabel: '$150k+ / yr', min: 150000, max: Infinity, filterValue: '150000' },
];

export function formatAnnualCompact(amount) {
  if (!Number.isFinite(amount) || amount <= 0) return '—';
  if (amount >= 1000000) {
    const millions = amount / 1000000;
    return `$${millions >= 10 ? Math.round(millions) : millions.toFixed(1)}M`;
  }
  const thousands = amount / 1000;
  if (thousands >= 100 || Math.abs(thousands - Math.round(thousands)) < 0.05) {
    return `$${Math.round(thousands)}k`;
  }
  return `$${thousands.toFixed(1)}k`;
}

export function buildSalaryDistribution(jobs) {
  const list = Array.isArray(jobs) ? jobs : [];
  const buckets = SALARY_BUCKETS.map((bucket) => ({
    ...bucket,
    count: 0,
    share: 0,
    samples: [],
  }));

  let disclosedCount = 0;
  const midpoints = [];
  let minValue = Infinity;
  let maxValue = -Infinity;

  list.forEach((job) => {
    const rawSalary = job && job.salary ? String(job.salary).trim() : '';
    if (!rawSalary) return;
    disclosedCount += 1;

    const range = parseAnnualSalaryRange(rawSalary);
    if (!range) return;

    const midpoint = Math.round((range.min + range.max) / 2);
    midpoints.push(midpoint);
    if (range.min < minValue) minValue = range.min;
    if (range.max > maxValue) maxValue = range.max;

    const target =
      buckets.find((bucket) => midpoint >= bucket.min && midpoint < bucket.max) ||
      buckets[buckets.length - 1];

    target.count += 1;
    if (target.samples.length < 2) {
      target.samples.push({
        title: job.title || 'Untitled role',
        company: job.company || '',
        salary: rawSalary,
      });
    }
  });

  const parsedCount = midpoints.length;
  buckets.forEach((bucket) => {
    bucket.share = parsedCount > 0 ? Math.round((bucket.count / parsedCount) * 100) : 0;
  });

  let medianMidpoint = null;
  if (parsedCount > 0) {
    const sorted = midpoints.slice().sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    medianMidpoint =
      sorted.length % 2 === 1
        ? sorted[mid]
        : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
  }

  return {
    buckets,
    totalJobs: list.length,
    disclosedCount,
    parsedCount,
    unlistedCount: list.length - disclosedCount,
    medianMidpoint,
    minValue: parsedCount > 0 ? minValue : null,
    maxValue: parsedCount > 0 ? maxValue : null,
  };
}

export function buildTopSkills(jobs, limit = 10) {
  const counts = new Map();
  (Array.isArray(jobs) ? jobs : []).forEach((job) => {
    if (!Array.isArray(job.tags)) return;
    const seenOnJob = new Set();
    job.tags.forEach((rawTag) => {
      const tag = String(rawTag || '').trim();
      if (!tag) return;
      const key = tag.toLowerCase();
      if (seenOnJob.has(key)) return;
      seenOnJob.add(key);

      const prev = counts.get(key);
      if (prev) {
        prev.count += 1;
      } else {
        counts.set(key, { name: tag, count: 1 });
      }
    });
  });

  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit);
}

export function buildWorkModelBreakdown(jobs) {
  let remote = 0;
  let onsite = 0;

  (Array.isArray(jobs) ? jobs : []).forEach((job) => {
    const isRemote =
      Boolean(job.remote) ||
      (job.location || '').toLowerCase().includes('remote') ||
      (job.type || '').toLowerCase().includes('remote');
    if (isRemote) {
      remote += 1;
    } else {
      onsite += 1;
    }
  });

  return [
    { name: 'Remote', value: remote, key: 'remote' },
    { name: 'On-site / Hybrid', value: onsite, key: 'onsite' },
  ].filter((item) => item.value > 0);
}

export function buildSourceBreakdown(jobs) {
  const counts = new Map();
  (Array.isArray(jobs) ? jobs : []).forEach((job) => {
    const source = job && job.source ? String(job.source).trim() : 'Other';
    counts.set(source, (counts.get(source) || 0) + 1);
  });

  return Array.from(counts.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export function buildPipelineFunnel(savedJobs) {
  const counts = { saved: 0, applied: 0, interview: 0, offer: 0, rejected: 0 };
  (Array.isArray(savedJobs) ? savedJobs : []).forEach((job) => {
    const status = job && job.status && counts[job.status] !== undefined ? job.status : 'saved';
    counts[status] += 1;
  });

  return JOB_STATUSES.map((status) => ({
    status: status.value,
    label: status.label,
    count: counts[status.value],
  }));
}

export function collectCoverLettersForBackup(savedJobs, generatedCoverLetters) {
  const byJobId = new Map();

  (Array.isArray(generatedCoverLetters) ? generatedCoverLetters : []).forEach((entry) => {
    if (!entry || typeof entry !== 'object') return;
    const jobId = typeof entry.jobId === 'string' ? entry.jobId.trim() : '';
    const content = typeof entry.content === 'string' ? entry.content.trim() : '';
    if (!jobId || !content) return;

    byJobId.set(jobId, {
      jobId,
      jobTitle: typeof entry.jobTitle === 'string' ? entry.jobTitle : '',
      company: typeof entry.company === 'string' ? entry.company : '',
      tone: typeof entry.tone === 'string' ? entry.tone : 'professional',
      content: entry.content,
      updatedAt: Number.isFinite(Number(entry.updatedAt)) ? Number(entry.updatedAt) : 0,
      linkedToTracker: false,
    });
  });

  (Array.isArray(savedJobs) ? savedJobs : []).forEach((job) => {
    if (!job || typeof job !== 'object') return;
    const jobId = typeof job.id === 'string' ? job.id.trim() : '';
    const content = typeof job.coverLetter === 'string' ? job.coverLetter.trim() : '';
    if (!jobId || !content) return;

    const existing = byJobId.get(jobId);
    const savedUpdatedAt = Number.isFinite(Number(job.coverLetterUpdatedAt))
      ? Number(job.coverLetterUpdatedAt)
      : Number.isFinite(Number(job.updatedAt))
      ? Number(job.updatedAt)
      : 0;

    if (!existing || savedUpdatedAt >= existing.updatedAt) {
      byJobId.set(jobId, {
        jobId,
        jobTitle: typeof job.title === 'string' ? job.title : (existing && existing.jobTitle) || '',
        company: typeof job.company === 'string' ? job.company : (existing && existing.company) || '',
        tone: typeof job.coverLetterTone === 'string' ? job.coverLetterTone : (existing && existing.tone) || 'professional',
        content: job.coverLetter,
        updatedAt: savedUpdatedAt || (existing ? existing.updatedAt : Date.now()),
        linkedToTracker: true,
      });
    } else {
      byJobId.set(jobId, {
        ...existing,
        jobTitle: existing.jobTitle || (typeof job.title === 'string' ? job.title : ''),
        company: existing.company || (typeof job.company === 'string' ? job.company : ''),
        linkedToTracker: true,
      });
    }
  });

  return Array.from(byJobId.values()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export function buildBackupPayload({
  profile = null,
  savedJobs = [],
  generatedCoverLetters = [],
  interviewPrep = null,
  alerts = [],
  recentSearches = [],
  hiddenJobIds = [],
  theme = 'light',
  density = 'comfortable',
  savedLayout = 'list',
} = {}) {
  const safeSavedJobs = Array.isArray(savedJobs) ? savedJobs : [];
  const coverLetters = collectCoverLettersForBackup(safeSavedJobs, generatedCoverLetters);
  const safeInterviewPrep = normalizeInterviewPrep(interviewPrep);

  return {
    version: 4,
    exportedAt: new Date().toISOString(),
    profile: profile && typeof profile === 'object' ? profile : null,
    savedJobs: safeSavedJobs,
    coverLetters,
    interviewPrep: safeInterviewPrep,
    alerts: Array.isArray(alerts) ? alerts : [],
    recentSearches: Array.isArray(recentSearches) ? recentSearches : [],
    hiddenJobIds: Array.isArray(hiddenJobIds) ? hiddenJobIds : [],
    preferences: {
      theme,
      density,
      savedLayout,
    },
    // Top-level copies kept for backward compatibility with v1/v2/v3 backup imports
    theme,
    density,
    savedLayout,
  };
}

export function normalizeInterviewPrep(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { practicedIds: [], notesById: {} };
  }
  const practicedSet = new Set();
  if (Array.isArray(raw.practicedIds)) {
    raw.practicedIds.forEach((id) => {
      if (typeof id === 'string' && id.trim()) practicedSet.add(id.trim());
    });
  } else if (raw.practicedIds && typeof raw.practicedIds === 'object') {
    Object.entries(raw.practicedIds).forEach(([id, active]) => {
      if (active && id.trim()) practicedSet.add(id.trim());
    });
  }

  const notesById = {};
  if (raw.notesById && typeof raw.notesById === 'object' && !Array.isArray(raw.notesById)) {
    Object.entries(raw.notesById).forEach(([id, text]) => {
      if (typeof text === 'string' && text.trim()) {
        notesById[id] = text;
      }
    });
  }

  return {
    practicedIds: Array.from(practicedSet),
    notesById,
  };
}

export function hasSavedProfileContent(profile) {
  if (!profile || typeof profile !== 'object') return false;
  return Boolean(
    (profile.fullName || '').trim() ||
      (profile.headline || '').trim() ||
      (profile.email || '').trim() ||
      (profile.location || '').trim() ||
      (profile.website || '').trim() ||
      (profile.summary || '').trim() ||
      (profile.skillsText || '').trim() ||
      (Array.isArray(profile.experience) && profile.experience.length > 0) ||
      (Array.isArray(profile.education) && profile.education.length > 0) ||
      Boolean(profile.resumeFile)
  );
}

export function parseAndValidateBackup(rawText) {
  let parsed;
  try {
    parsed = JSON.parse(String(rawText || ''));
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid backup structure. Expected a JSON object.');
  }

  const hasValidSaved = Array.isArray(parsed.savedJobs);
  const hasValidCoverLetters = Array.isArray(parsed.coverLetters);
  const hasValidInterviewPrep = Boolean(
    parsed.interviewPrep && typeof parsed.interviewPrep === 'object' && !Array.isArray(parsed.interviewPrep)
  );
  const hasValidAlerts = Array.isArray(parsed.alerts);
  const hasValidRecent = Array.isArray(parsed.recentSearches);
  const hasValidHidden = Array.isArray(parsed.hiddenJobIds);
  const hasValidProfile = Boolean(parsed.profile && typeof parsed.profile === 'object' && !Array.isArray(parsed.profile));

  if (
    !hasValidSaved &&
    !hasValidCoverLetters &&
    !hasValidInterviewPrep &&
    !hasValidAlerts &&
    !hasValidRecent &&
    !hasValidHidden &&
    !hasValidProfile
  ) {
    throw new Error('No recognized GitHub Jobs backup data found in this file.');
  }

  const validSavedJobs = hasValidSaved
    ? parsed.savedJobs.filter(
        (item) => item && typeof item === 'object' && typeof item.id === 'string' && typeof item.title === 'string'
      )
    : [];

  const validCoverLetters = hasValidCoverLetters
    ? parsed.coverLetters.filter(
        (item) =>
          item &&
          typeof item === 'object' &&
          typeof item.jobId === 'string' &&
          typeof item.content === 'string' &&
          item.content.trim().length > 0
      )
    : [];

  const normalizedInterviewPrep = hasValidInterviewPrep
    ? normalizeInterviewPrep(parsed.interviewPrep)
    : { practicedIds: [], notesById: {} };

  const validAlerts = hasValidAlerts
    ? parsed.alerts.filter((item) => item && typeof item === 'object' && typeof item.id === 'string')
    : [];

  const validRecent = hasValidRecent
    ? parsed.recentSearches.filter((item) => item && typeof item === 'object' && typeof item.id === 'string')
    : [];

  const validHidden = hasValidHidden
    ? parsed.hiddenJobIds.filter((id) => typeof id === 'string')
    : [];

  const notesCount = validSavedJobs.filter(
    (job) => typeof job.notes === 'string' && job.notes.trim().length > 0
  ).length;

  const combinedCoverLetters = collectCoverLettersForBackup(validSavedJobs, validCoverLetters);
  const prefs = parsed.preferences && typeof parsed.preferences === 'object' ? parsed.preferences : {};

  return {
    data: {
      version: Number(parsed.version) || 1,
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : '',
      hasValidProfile,
      hasValidSaved,
      hasValidCoverLetters,
      hasValidInterviewPrep,
      hasValidAlerts,
      hasValidRecent,
      hasValidHidden,
      profile: hasValidProfile ? parsed.profile : null,
      savedJobs: validSavedJobs,
      coverLetters: validCoverLetters,
      interviewPrep: normalizedInterviewPrep,
      alerts: validAlerts,
      recentSearches: validRecent,
      hiddenJobIds: validHidden,
      theme: prefs.theme || parsed.theme || '',
      density: prefs.density || parsed.density || '',
      savedLayout: prefs.savedLayout || parsed.savedLayout || '',
    },
    summary: {
      version: Number(parsed.version) || 1,
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : '',
      hasProfile: hasValidProfile && hasSavedProfileContent(parsed.profile),
      profileName: hasValidProfile && typeof parsed.profile.fullName === 'string' ? parsed.profile.fullName.trim() : '',
      profileHeadline: hasValidProfile && typeof parsed.profile.headline === 'string' ? parsed.profile.headline.trim() : '',
      hasResumeFile: Boolean(hasValidProfile && parsed.profile.resumeFile && parsed.profile.resumeFile.name),
      savedJobsCount: validSavedJobs.length,
      notesCount,
      coverLettersCount: combinedCoverLetters.length,
      interviewPracticedCount: normalizedInterviewPrep.practicedIds.length,
      interviewNotesCount: Object.keys(normalizedInterviewPrep.notesById).length,
      alertsCount: validAlerts.length,
      recentSearchesCount: validRecent.length,
      hiddenJobsCount: validHidden.length,
    },
  };
}

function escapeIcsText(value) {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function toIcsDate(dateStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || '').trim());
  if (!match) return '';
  return `${match[1]}${match[2]}${match[3]}`;
}

function nextIcsDate(dateStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || '').trim());
  if (!match) return '';
  const d = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + 1));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

export function buildFollowUpIcs(jobs) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GitHub Jobs//Application Tracker//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  let eventCount = 0;
  (Array.isArray(jobs) ? jobs : []).forEach((job) => {
    if (!job || !job.followUpDate) return;
    const dtStart = toIcsDate(job.followUpDate);
    const dtEnd = nextIcsDate(job.followUpDate);
    if (!dtStart || !dtEnd) return;

    eventCount += 1;
    const uid = `${String(job.id || eventCount).replace(/[^a-zA-Z0-9-]/g, '')}-followup@github-jobs.local`;
    const summary = `Follow up: ${job.title || 'Job application'}${job.company ? ` at ${job.company}` : ''}`;
    const descParts = [`Status: ${getStatusLabel(job.status || 'saved')}`];
    if (job.notes && job.notes.trim()) descParts.push(`Notes: ${job.notes.trim()}`);
    if (job.url && isSafeHttpUrl(job.url)) descParts.push(`Listing: ${job.url}`);

    lines.push(
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:${escapeIcsText(summary)}`,
      `DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`,
      'END:VEVENT'
    );
  });

  if (eventCount === 0) return '';
  lines.push('END:VCALENDAR', '');
  return lines.join('\r\n');
}

