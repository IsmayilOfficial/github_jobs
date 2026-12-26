export const INTERVIEW_CATEGORIES = [
  { value: 'all', label: 'All' },
  { value: 'technical', label: 'Technical' },
  { value: 'system-design', label: 'System Design' },
  { value: 'behavioral', label: 'Behavioral' },
];

const SKILL_TEMPLATES = [
  {
    match: ['react', 'next', 'vue', 'svelte', 'angular', 'frontend', 'ui'],
    category: 'technical',
    build: (skill) => ({
      topic: skill,
      question: `Using ${skill}, how would you build a real-time dashboard tracking five cats fighting over one sunny windowsill without janky re-renders?`,
      tip: 'Cover state colocation, memoization, throttling high-frequency sensor updates, and accessible live-region announcements.',
    }),
  },
  {
    match: ['typescript', 'javascript', 'js', 'ts'],
    category: 'technical',
    build: (skill) => ({
      topic: skill,
      question: `In ${skill}, how would you model a smart cat flap event stream where a cat can be "entering", "exiting", or "staring indecisively for 4 minutes"?`,
      tip: 'Mention discriminated unions, exhaustive state handling, and defensive parsing of untrusted IoT payloads.',
    }),
  },
  {
    match: ['python', 'django', 'flask', 'fastapi'],
    category: 'technical',
    build: (skill) => ({
      topic: skill,
      question: `How would you structure a ${skill} service that predicts optimal wet-food dispenser schedules from noisy collar-accelerometer logs?`,
      tip: 'Discuss clean modular boundaries, input validation, async I/O vs CPU work, and deterministic testing with fixtures.',
    }),
  },
  {
    match: ['node', 'express', 'backend', 'api', 'rest', 'graphql'],
    category: 'technical',
    build: (skill) => ({
      topic: skill,
      question: `Your ${skill} API powers 50,000 automated laser-pointer toys. How do you handle rate limiting when a single kitten triggers 400 requests per second?`,
      tip: 'Explain token-bucket or sliding-window limiting, clear 429 retry headers, idempotency, and graceful backpressure.',
    }),
  },
  {
    match: ['sql', 'postgres', 'mysql', 'database', 'mongo', 'redis'],
    category: 'technical',
    build: (skill) => ({
      topic: skill,
      question: `With ${skill}, how would you design indexes and queries to answer "which cat used the litter box most in the last 7 days" without slowing down live writes?`,
      tip: 'Address time-series partitioning or composite indexes, write amplification trade-offs, and read replicas or rollup tables.',
    }),
  },
  {
    match: ['docker', 'kubernetes', 'k8s', 'aws', 'gcp', 'azure', 'devops', 'ci', 'terraform'],
    category: 'system-design',
    build: (skill) => ({
      topic: skill,
      question: `How would you use ${skill} to roll out firmware updates to smart litter boxes across 3 regions with zero downtime during peak morning zoomies?`,
      tip: 'Talk through canary rollouts, health checks, automated rollback triggers, and staged ring deployments.',
    }),
  },
  {
    match: ['css', 'tailwind', 'design', 'figma', 'accessibility', 'a11y', 'ux'],
    category: 'technical',
    build: (skill) => ({
      topic: skill,
      question: `Using ${skill}, how would you design a dark-mode cat-tracker mobile UI that remains legible at 3 AM when a cat wakes you up for snacks?`,
      tip: 'Highlight contrast ratios (WCAG AA), generous touch targets for sleepy thumbs, and optical weight compensation in dark mode.',
    }),
  },
  {
    match: ['data', 'ml', 'ai', 'pandas', 'pytorch', 'analytics'],
    category: 'technical',
    build: (skill) => ({
      topic: skill,
      question: `Using ${skill}, how would you evaluate a model that classifies "purring happily" versus "plotting to knock over your mug" when classes are imbalanced?`,
      tip: 'Mention precision/recall, PR-AUC over accuracy, labeling ambiguity, and cost of false positives vs false negatives.',
    }),
  },
];

const ROLE_QUESTIONS = [
  {
    id: 'sys-feeder',
    roles: ['backend', 'full', 'engineer', 'architect', 'software', 'platform'],
    category: 'system-design',
    topic: 'Distributed Reliability',
    question: 'Design a smart treat dispenser service that guarantees a hungry cat never gets double-fed during a network partition — or worse, skipped entirely.',
    tip: 'Compare at-least-once vs at-most-once semantics, idempotency keys, local offline schedules, and dead-letter alerting.',
  },
  {
    id: 'sys-gps',
    roles: ['mobile', 'ios', 'android', 'frontend', 'full', 'engineer', 'iot'],
    category: 'system-design',
    topic: 'Offline & Battery',
    question: 'Design a neighborhood cat-GPS collar app that stays accurate while preserving a 7-day battery life and surviving spotty basement Wi-Fi.',
    tip: 'Cover adaptive polling intervals, geofencing triggers, background sync queuing, and stale-location UI honesty.',
  },
  {
    id: 'sys-meow',
    roles: ['product', 'design', 'frontend', 'full', 'ux'],
    category: 'system-design',
    topic: 'Product & UX',
    question: 'Design an onboarding flow for a multi-cat household tracker where owners can identify each cat quickly and share feeding logs with a pet sitter.',
    tip: 'Focus on progressive disclosure, frictionless guest permissions, clear audit trails, and preventing accidental double-feeding.',
  },
  {
    id: 'sys-log',
    roles: ['data', 'backend', 'devops', 'sre', 'platform', 'engineer'],
    category: 'system-design',
    topic: 'Observability',
    question: 'A sudden spike in 3 AM "missing whisker" error logs wakes the on-call team. How do you triage, isolate, and prevent alert fatigue?',
    tip: 'Explain log correlation IDs, SLO burn-rate alerts, isolating noisy tenants, and writing blameless postmortems.',
  },
  {
    id: 'tech-auth',
    roles: ['security', 'backend', 'full', 'engineer', 'software'],
    category: 'technical',
    topic: 'Auth & Permissions',
    question: 'How would you implement access control on a smart cat-door API so the neighbor’s curious tabby cannot spoof your cat’s RFID badge?',
    tip: 'Discuss cryptographic challenge-response tokens, device rotation, least-privilege scopes, and rate-limited replay protection.',
  },
  {
    id: 'tech-perf',
    roles: ['frontend', 'full', 'web', 'ui', 'engineer'],
    category: 'technical',
    topic: 'Web Performance',
    question: 'Your cat-adoption feed renders 2,000 high-resolution kitten photos and feels sluggish on mobile. How do you optimize load and scroll performance?',
    tip: 'Mention responsive image formats, lazy loading, list virtualization, caching headers, and Core Web Vitals (LCP/CLS).',
  },
  {
    id: 'beh-zoomies',
    roles: [],
    category: 'behavioral',
    topic: 'Prioritization',
    question: 'Tell me about a time production broke right when everyone thought the system was peacefully napping. How did you handle communication and recovery?',
    tip: 'Use STAR structure: clear ownership, calm stakeholder updates, pragmatic mitigation first, and durable follow-up fix.',
  },
  {
    id: 'beh-stubborn',
    roles: [],
    category: 'behavioral',
    topic: 'Collaboration',
    question: 'Describe a disagreement with a teammate who was as stubborn as a cat outside a closed bedroom door. How did you reach a decision?',
    tip: 'Show empathy, evidence-based trade-off analysis, willingness to disagree and commit, and preserving team trust.',
  },
  {
    id: 'beh-curiosity',
    roles: [],
    category: 'behavioral',
    topic: 'Learning & Ownership',
    question: 'Share a time your curiosity led you to poke around an unfamiliar codebase or tool and uncover an unexpected bug or improvement.',
    tip: 'Highlight initiative, validating assumptions with data or tests, and sharing what you learned with the team.',
  },
  {
    id: 'beh-scope',
    roles: [],
    category: 'behavioral',
    topic: 'Scope Trade-offs',
    question: 'Tell me about a project where stakeholders wanted a full robotic cat castle by Friday, and you had to negotiate a pragmatic v1.',
    tip: 'Emphasize aligning on core user outcome, articulating risk clearly, proposing phased milestones, and delivering reliably.',
  },
];

function parseSkills(raw) {
  if (!raw || typeof raw !== 'string') return [];
  const seen = new Set();
  return raw
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter((s) => {
      if (!s) return false;
      const key = s.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function seededShuffle(items, seed) {
  const arr = items.slice();
  let state = (seed + 1) * 9301 + 49297;
  for (let i = arr.length - 1; i > 0; i -= 1) {
    state = (state * 9301 + 49297) % 233280;
    const j = Math.floor((state / 233280) * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function generateCatTechQuestions({
  role = '',
  skillsText = '',
  category = 'all',
  seed = 0,
  limit = 6,
}) {
  const cleanRole = (role || '').trim().toLowerCase();
  const skills = parseSkills(skillsText);
  const pool = [];
  const usedQuestions = new Set();

  // 1. Add skill-matched cat-tech questions first
  skills.forEach((skill, idx) => {
    const lowerSkill = skill.toLowerCase();
    const matchedTemplate = SKILL_TEMPLATES.find((tpl) =>
      tpl.match.some((kw) => lowerSkill.includes(kw))
    );

    if (matchedTemplate) {
      const built = matchedTemplate.build(skill);
      if (!usedQuestions.has(built.question)) {
        usedQuestions.add(built.question);
        pool.push({
          id: `skill-${idx}-${lowerSkill.replace(/[^a-z0-9]+/g, '-')}`,
          category: matchedTemplate.category,
          topic: built.topic,
          question: built.question,
          tip: built.tip,
        });
      }
    } else if (pool.length < 4) {
      const customQuestion = `How have you used ${skill} in production, and how would you adapt it for a real-time smart cat-cafe monitoring app handling sudden bursts of traffic?`;
      if (!usedQuestions.has(customQuestion)) {
        usedQuestions.add(customQuestion);
        pool.push({
          id: `custom-skill-${idx}-${lowerSkill.replace(/[^a-z0-9]+/g, '-')}`,
          category: 'technical',
          topic: skill,
          question: customQuestion,
          tip: `Be concrete about trade-offs, debugging pitfalls, and testing strategies specific to ${skill}.`,
        });
      }
    }
  });

  // 2. Add role-relevant system design, technical, and behavioral questions
  const prioritizedRole = ROLE_QUESTIONS.slice().sort((a, b) => {
    const aHit = a.roles.length > 0 && a.roles.some((kw) => cleanRole.includes(kw)) ? 1 : 0;
    const bHit = b.roles.length > 0 && b.roles.some((kw) => cleanRole.includes(kw)) ? 1 : 0;
    return bHit - aHit;
  });

  prioritizedRole.forEach((item) => {
    if (usedQuestions.has(item.question)) return;
    usedQuestions.add(item.question);
    pool.push({
      id: item.id,
      category: item.category,
      topic: item.topic,
      question: item.question,
      tip: item.tip,
    });
  });

  const filtered =
    category && category !== 'all'
      ? pool.filter((item) => item.category === category)
      : pool;

  const arranged = seed > 0 ? seededShuffle(filtered, seed) : filtered;
  return arranged.slice(0, limit);
}

export function getCategoryLabel(categoryValue) {
  const match = INTERVIEW_CATEGORIES.find((item) => item.value === categoryValue);
  return match ? match.label : 'General';
}
