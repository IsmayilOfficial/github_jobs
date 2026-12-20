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
