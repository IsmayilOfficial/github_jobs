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

