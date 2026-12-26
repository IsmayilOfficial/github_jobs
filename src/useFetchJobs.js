import { useReducer, useEffect, useCallback, useState } from 'react';
import axios from 'axios';
import { extractTextBlocks, formatJobType, isSafeHttpUrl } from './jobUtils';

const ACTIONS = {
  MAKE_REQUEST: 'make-request',
  GET_DATA: 'get-data',
  ERROR: 'error',
};

const ARBEITNOW_URL = 'https://www.arbeitnow.com/api/job-board-api';
const REMOTIVE_URL = 'https://remotive.com/api/remote-jobs';
const JOBICY_URL = 'https://jobicy.com/api/v2/remote-jobs?count=50';
const FEED_CACHE_KEY = 'github_jobs_cached_feed_v1';

function readCachedFeed() {
  try {
    const raw = window.localStorage.getItem(FEED_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.jobs) || parsed.jobs.length === 0) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeCachedFeed(jobs, sources) {
  try {
    // Store a compact snapshot so localStorage stays well under quota
    const compactJobs = jobs.slice(0, 200);
    window.localStorage.setItem(
      FEED_CACHE_KEY,
      JSON.stringify({
        jobs: compactJobs,
        sources,
        cachedAt: Date.now(),
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeArbeitnowJob(item) {
  const { excerpt, blocks } = extractTextBlocks(item.description);
  const typeLabel =
    Array.isArray(item.job_types) && item.job_types.length > 0
      ? item.job_types.map(formatJobType).join(', ')
      : item.remote
      ? 'Remote'
      : 'On-site';

  return {
    id: `arbeitnow-${item.slug}`,
    title: item.title || 'Untitled Role',
    company: item.company_name || 'Company',
    location: item.location || (item.remote ? 'Remote' : 'Location unspecified'),
    remote: Boolean(item.remote),
    type: typeLabel,
    salary: '',
    createdAt: item.created_at ? item.created_at * 1000 : Date.now(),
    url: isSafeHttpUrl(item.url) ? item.url : '',
    logo: '',
    source: 'Arbeitnow',
    tags: Array.isArray(item.tags) ? item.tags.slice(0, 6) : [],
    excerpt,
    blocks,
  };
}

function normalizeRemotiveJob(item) {
  const { excerpt, blocks } = extractTextBlocks(item.description);
  const typeLabel = formatJobType(item.job_type) || 'Full Time';

  return {
    id: `remotive-${item.id}`,
    title: item.title || 'Untitled Role',
    company: item.company_name || 'Company',
    location: item.candidate_required_location || 'Remote',
    remote: true,
    type: typeLabel,
    salary: item.salary ? String(item.salary).trim() : '',
    createdAt: item.publication_date ? new Date(item.publication_date).getTime() : Date.now(),
    url: isSafeHttpUrl(item.url) ? item.url : '',
    logo: isSafeHttpUrl(item.company_logo) ? item.company_logo : '',
    source: 'Remotive',
    tags: Array.isArray(item.tags) ? item.tags.slice(0, 6) : [],
    excerpt,
    blocks,
  };
}

const CURRENCY_SYMBOLS = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  CAD: 'CA$',
  AUD: 'A$',
};

function formatCompactAmount(val) {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return '';
  if (num >= 1000) {
    const k = num / 1000;
    return `${Math.abs(k - Math.round(k)) < 0.05 ? Math.round(k) : k.toFixed(1)}k`;
  }
  return String(Math.round(num));
}

function formatJobicySalary(item) {
  const rawMin = item.salaryMin ?? item.annualSalaryMin;
  const rawMax = item.salaryMax ?? item.annualSalaryMax;
  const minVal = rawMin != null && Number.isFinite(Number(rawMin)) && Number(rawMin) > 0 ? Number(rawMin) : null;
  const maxVal = rawMax != null && Number.isFinite(Number(rawMax)) && Number(rawMax) > 0 ? Number(rawMax) : null;
  if (!minVal && !maxVal) return '';

  const currencyCode = String(item.salaryCurrency || 'USD').toUpperCase();
  const symbol = CURRENCY_SYMBOLS[currencyCode] || `${currencyCode} `;
  const period = String(item.salaryPeriod || 'yearly').toLowerCase();
  const suffix =
    period.includes('hour') ? '/hour' :
    period.includes('month') ? '/month' :
    period.includes('day') ? '/day' :
    '';

  if (minVal && maxVal && minVal !== maxVal) {
    return `${symbol}${formatCompactAmount(minVal)} - ${symbol}${formatCompactAmount(maxVal)}${suffix}`;
  }
  return `${symbol}${formatCompactAmount(minVal || maxVal)}${suffix}`;
}

function normalizeJobicyJob(item) {
  const { excerpt, blocks } = extractTextBlocks(item.jobDescription || item.jobExcerpt);
  const rawTypes = Array.isArray(item.jobType) ? item.jobType : item.jobType ? [item.jobType] : [];
  const typeLabel = rawTypes.length > 0 ? rawTypes.map((t) => formatJobType(String(t))).join(', ') : 'Full Time';

  const tags = [];
  if (Array.isArray(item.jobIndustry)) {
    item.jobIndustry.forEach((ind) => {
      if (ind && typeof ind === 'string') tags.push(ind.replace(/&amp;/g, '&').trim());
    });
  }
  if (item.jobLevel && typeof item.jobLevel === 'string' && item.jobLevel.toLowerCase() !== 'any') {
    tags.push(item.jobLevel.trim());
  }

  return {
    id: `jobicy-${item.id}`,
    title: item.jobTitle || 'Untitled Role',
    company: item.companyName || 'Company',
    location: item.jobGeo || 'Remote',
    remote: true,
    type: typeLabel,
    salary: formatJobicySalary(item),
    createdAt: item.pubDate ? new Date(item.pubDate).getTime() : Date.now(),
    url: isSafeHttpUrl(item.url) ? item.url : '',
    logo: isSafeHttpUrl(item.companyLogo) ? item.companyLogo : '',
    source: 'Jobicy',
    tags: tags.slice(0, 6),
    excerpt,
    blocks,
  };
}

function reducer(state, action) {
  switch (action.type) {
    case ACTIONS.MAKE_REQUEST:
      return { ...state, loading: true, error: null };
    case ACTIONS.GET_DATA:
      return {
        loading: false,
        error: null,
        jobs: action.payload.jobs,
        sources: action.payload.sources,
        usingCache: Boolean(action.payload.usingCache),
        lastFetchedAt: action.payload.lastFetchedAt || Date.now(),
      };
    case ACTIONS.ERROR:
      return {
        loading: false,
        error: action.payload.error,
        jobs: [],
        sources: [],
        usingCache: false,
        lastFetchedAt: null,
      };
    default:
      return state;
  }
}

export default function useFetchJobs() {
  const [state, dispatch] = useReducer(reducer, {
    jobs: [],
    loading: true,
    error: null,
    sources: [],
    usingCache: false,
    lastFetchedAt: null,
  });
  const [reloadTick, setReloadTick] = useState(0);

  const refetch = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const source = axios.CancelToken.source();
    let active = true;

    dispatch({ type: ACTIONS.MAKE_REQUEST });

    Promise.allSettled([
      axios.get(ARBEITNOW_URL, { cancelToken: source.token, timeout: 12000 }),
      axios.get(REMOTIVE_URL, { cancelToken: source.token, timeout: 12000 }),
      axios.get(JOBICY_URL, { cancelToken: source.token, timeout: 12000 }),
    ]).then(([arbeitnowRes, remotiveRes, jobicyRes]) => {
      if (!active) return;

      const combined = [];
      const activeSources = [];

      if (
        remotiveRes.status === 'fulfilled' &&
        remotiveRes.value &&
        remotiveRes.value.data &&
        Array.isArray(remotiveRes.value.data.jobs)
      ) {
        const remotiveJobs = remotiveRes.value.data.jobs.map(normalizeRemotiveJob);
        combined.push(...remotiveJobs);
        if (remotiveJobs.length > 0) activeSources.push('Remotive');
      }

      if (
        jobicyRes.status === 'fulfilled' &&
        jobicyRes.value &&
        jobicyRes.value.data &&
        Array.isArray(jobicyRes.value.data.jobs)
      ) {
        const jobicyJobs = jobicyRes.value.data.jobs.map(normalizeJobicyJob);
        combined.push(...jobicyJobs);
        if (jobicyJobs.length > 0) activeSources.push('Jobicy');
      }

      if (
        arbeitnowRes.status === 'fulfilled' &&
        arbeitnowRes.value &&
        arbeitnowRes.value.data &&
        Array.isArray(arbeitnowRes.value.data.data)
      ) {
        const arbeitnowJobs = arbeitnowRes.value.data.data.map(normalizeArbeitnowJob);
        combined.push(...arbeitnowJobs);
        if (arbeitnowJobs.length > 0) activeSources.push('Arbeitnow');
      }

      if (combined.length === 0) {
        const wasCanceled =
          (arbeitnowRes.status === 'rejected' && axios.isCancel(arbeitnowRes.reason)) ||
          (remotiveRes.status === 'rejected' && axios.isCancel(remotiveRes.reason)) ||
          (jobicyRes.status === 'rejected' && axios.isCancel(jobicyRes.reason));
        if (wasCanceled) return;

        const cached = readCachedFeed();
        if (cached) {
          dispatch({
            type: ACTIONS.GET_DATA,
            payload: {
              jobs: cached.jobs,
              sources: cached.sources || [],
              usingCache: true,
              lastFetchedAt: cached.cachedAt || null,
            },
          });
          return;
        }

        dispatch({
          type: ACTIONS.ERROR,
          payload: { error: 'Could not reach the live job feeds right now. Please try again.' },
        });
        return;
      }

      const seen = new Set();
      const deduped = combined
        .filter((job) => {
          if (seen.has(job.id)) return false;
          seen.add(job.id);
          return true;
        })
        .sort((a, b) => b.createdAt - a.createdAt);

      writeCachedFeed(deduped, activeSources);

      dispatch({
        type: ACTIONS.GET_DATA,
        payload: {
          jobs: deduped,
          sources: activeSources,
          usingCache: false,
          lastFetchedAt: Date.now(),
        },
      });
    });

    return () => {
      active = false;
      source.cancel();
    };
  }, [reloadTick]);

  return { ...state, refetch };
}