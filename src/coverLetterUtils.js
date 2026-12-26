import { isSafeHttpUrl } from './jobUtils';

export const COVER_LETTER_TONES = [
  { value: 'professional', label: 'Professional' },
  { value: 'enthusiastic', label: 'Enthusiastic' },
  { value: 'concise', label: 'Concise' },
  { value: 'casual-cat', label: 'Casual Cat' },
];

function parseSkills(raw) {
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

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function findMatchingSkills(skillsInput, job) {
  const skills = Array.isArray(skillsInput) ? skillsInput : parseSkills(skillsInput);
  if (skills.length === 0 || !job) return [];

  const blockText = Array.isArray(job.blocks)
    ? job.blocks.map((block) => block.text || '').join(' ')
    : '';
  const haystack = [
    job.title || '',
    job.excerpt || '',
    blockText,
    ...(Array.isArray(job.tags) ? job.tags : []),
  ]
    .join(' ')
    .toLowerCase();

  if (!haystack.trim()) return [];

  return skills.filter((skill) => {
    const clean = skill.toLowerCase();
    if (clean.length <= 2) {
      const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(clean)}([^a-z0-9]|$)`, 'i');
      return pattern.test(haystack);
    }
    return haystack.includes(clean);
  });
}

const ROLE_STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'senior', 'junior', 'lead', 'staff', 'principal', 'mid', 'level', 'entry', 'remote',
]);

export function computeJobMatch(job, profile) {
  if (!job || !profile) {
    return { score: 0, matchedSkills: [], roleMatched: false };
  }

  const allSkills = parseSkills(profile.skillsText);
  const matchedSkills = findMatchingSkills(allSkills, job);

  const rawHeadline = (profile.headline || '').toLowerCase();
  const roleTokens = rawHeadline
    .split(/[^a-z0-9+#]+/)
    .filter((tok) => tok.length >= 3 && !ROLE_STOP_WORDS.has(tok));

  const titleLower = (job.title || '').toLowerCase();
  const roleMatchedCount = roleTokens.filter((tok) => titleLower.includes(tok)).length;
  const roleMatched = roleTokens.length > 0 && roleMatchedCount > 0;
  const roleRatio = roleTokens.length > 0 ? roleMatchedCount / roleTokens.length : 0;

  if (allSkills.length === 0 && roleTokens.length === 0) {
    return { score: 0, matchedSkills: [], roleMatched: false };
  }

  const skillDenom = Math.min(Math.max(allSkills.length, 1), 6);
  const skillRatio = allSkills.length > 0 ? Math.min(matchedSkills.length / skillDenom, 1) : 0;

  let rawScore = 0;
  if (allSkills.length > 0 && roleTokens.length > 0) {
    rawScore = skillRatio * 75 + roleRatio * 25;
  } else if (allSkills.length > 0) {
    rawScore = skillRatio * 100;
  } else {
    rawScore = roleRatio * 100;
  }

  const score = Math.round(Math.min(rawScore, 100));
  return { score, matchedSkills, roleMatched };
}

function formatSkillPhrase(list) {
  if (list.length === 0) return '';
  if (list.length === 1) return list[0];
  if (list.length === 2) return `${list[0]} and ${list[1]}`;
  const subset = list.slice(0, 5);
  return `${subset.slice(0, -1).join(', ')}, and ${subset[subset.length - 1]}`;
}

function formatTodayReadable() {
  try {
    return new Date().toLocaleDateString(undefined, {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function normalizeWebsite(raw) {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return isSafeHttpUrl(candidate) ? candidate : '';
}

export function draftCoverLetter({ profile, job, tone = 'professional', customNote = '' }) {
  if (!job) return '';

  const p = profile || {};
  const fullName = (p.fullName || '').trim() || 'Applicant';
  const headline = (p.headline || '').trim();
  const email = (p.email || '').trim();
  const location = (p.location || '').trim();
  const website = normalizeWebsite(p.website);
  const summary = (p.summary || '').trim();
  const allSkills = parseSkills(p.skillsText);
  const matchedSkills = findMatchingSkills(allSkills, job);

  const filledExp = (Array.isArray(p.experience) ? p.experience : []).filter(
    (item) => (item.role || '').trim() || (item.company || '').trim()
  );
  const latestExp = filledExp[0] || null;

  const filledEdu = (Array.isArray(p.education) ? p.education : []).filter(
    (item) => (item.degree || '').trim() || (item.school || '').trim()
  );
  const latestEdu = filledEdu[0] || null;

  const roleTitle = (job.title || 'this role').trim();
  const companyName = (job.company || 'your team').trim();
  const workContext = job.remote ? 'remote' : job.location ? `${job.location}-based` : '';
  const note = (customNote || '').trim();

  const headerLines = [fullName];
  const contactParts = [email, location, website].filter(Boolean);
  if (contactParts.length > 0) headerLines.push(contactParts.join(' · '));
  headerLines.push('', formatTodayReadable(), '', `Hiring Team`, companyName);

  const signOffLines = [];
  if (tone === 'enthusiastic') {
    signOffLines.push('Best regards,', '', fullName);
  } else if (tone === 'concise') {
    signOffLines.push('Best,', fullName);
  } else if (tone === 'casual-cat') {
    signOffLines.push('Warm purrs,', '', fullName);
  } else {
    signOffLines.push('Sincerely,', '', fullName);
  }

  const articleForHeadline = headline
    ? /^[aeiou]/i.test(headline)
      ? `an ${headline}`
      : `a ${headline}`
    : '';

  const openingByTone = {
    professional: `I am writing to express my interest in the ${roleTitle} position at ${companyName}.${
      articleForHeadline ? ` As ${articleForHeadline}, I bring hands-on experience delivering reliable, user-focused work that aligns with your team's needs.` : ''
    }`,
    enthusiastic: `I was excited to come across the ${roleTitle} opportunity at ${companyName}${
      workContext ? ` (${workContext})` : ''
    }!${articleForHeadline ? ` As ${articleForHeadline}, I would love to bring my energy and experience to help your team succeed.` : ' I would love the chance to contribute my skills to what your team is building.'}`,
    concise: `I'm applying for the ${roleTitle} role at ${companyName}.${
      articleForHeadline ? ` I'm ${articleForHeadline} focused on shipping practical, high-impact work.` : ''
    }`,
    'casual-cat': `Hi ${companyName} team — I spotted your ${roleTitle} opening${
      workContext ? ` (${workContext})` : ''
    } and immediately perked up my ears.${
      articleForHeadline
        ? ` As ${articleForHeadline}, I always land on my feet when it comes to shipping solid work and keeping projects humming.`
        : ' I love chasing down tricky problems and always land on my feet.'
    }`,
  };

  const paragraphs = [openingByTone[tone] || openingByTone.professional];

  if (tone === 'concise') {
    const conciseParts = [];
    if (latestExp) {
      const rolePart = [latestExp.role.trim(), latestExp.company.trim() ? `at ${latestExp.company.trim()}` : '']
        .filter(Boolean)
        .join(' ');
      if (rolePart) {
        conciseParts.push(
          `Most recently, I worked as ${rolePart}${
            latestExp.highlights.trim() ? ` — ${latestExp.highlights.trim().replace(/\.$/, '')}.` : '.'
          }`
        );
      }
    } else if (summary) {
      conciseParts.push(summary);
    }

    if (matchedSkills.length > 0) {
      conciseParts.push(`Relevant skills I bring include ${formatSkillPhrase(matchedSkills)}.`);
    } else if (allSkills.length > 0) {
      conciseParts.push(`Core skills include ${formatSkillPhrase(allSkills)}.`);
    }

    if (note) conciseParts.push(note);
    if (conciseParts.length > 0) paragraphs.push(conciseParts.join(' '));

    paragraphs.push(
      `I would welcome a brief conversation about how I can contribute to ${companyName}. Thank you for your time and consideration.`
    );
  } else {
    if (latestExp) {
      const expLead = [
        latestExp.role.trim() || 'my most recent role',
        latestExp.company.trim() ? `at ${latestExp.company.trim()}` : '',
        latestExp.period.trim() ? `(${latestExp.period.trim()})` : '',
      ]
        .filter(Boolean)
        .join(' ');

      const expHighlight = latestExp.highlights.trim();
      const expText = expHighlight
        ? `Most recently, in ${expLead}, I ${expHighlight.charAt(0).toLowerCase() + expHighlight.slice(1).replace(/\.$/, '')}.`
        : `Most recently, I served in ${expLead}, where I focused on delivering measurable outcomes and collaborating closely across teams.`;

      paragraphs.push(summary ? `${expText} ${summary}` : expText);
    } else if (summary) {
      paragraphs.push(summary);
    }

    if (matchedSkills.length > 0) {
      const skillSentence =
        tone === 'enthusiastic'
          ? `What makes this role an especially strong fit is the overlap with my background in ${formatSkillPhrase(matchedSkills)}. I'm eager to put these skills to work on day one at ${companyName}.`
          : tone === 'casual-cat'
          ? `Looks like a purr-fect overlap in our toolkit too — I spend plenty of time working with ${formatSkillPhrase(matchedSkills)}, so I can pounce right in and help out from day one.`
          : `My background aligns closely with the requirements of this role, particularly in ${formatSkillPhrase(matchedSkills)}. I am confident this experience would allow me to contribute effectively from the start.`;
      paragraphs.push(skillSentence);
    } else if (allSkills.length > 0) {
      paragraphs.push(
        tone === 'casual-cat'
          ? `My favorite tricks in the box include ${formatSkillPhrase(allSkills)}, and I'm always curious enough to pick up new tools fast.`
          : `My core strengths include ${formatSkillPhrase(allSkills)}, and I enjoy picking up new tools quickly to solve practical problems for the team.`
      );
    }

    if (latestEdu) {
      const eduText = [
        latestEdu.degree.trim(),
        latestEdu.school.trim() ? `from ${latestEdu.school.trim()}` : '',
        latestEdu.year.trim() ? `(${latestEdu.year.trim()})` : '',
      ]
        .filter(Boolean)
        .join(' ');
      if (eduText) {
        paragraphs.push(
          tone === 'casual-cat'
            ? `On the formal side, I also hold ${eduText}.`
            : `I also hold ${eduText}.`
        );
      }
    }

    if (note) {
      paragraphs.push(note);
    }

    paragraphs.push(
      tone === 'enthusiastic'
        ? `Thank you for considering my application. I would love the opportunity to speak with your team about how I can help ${companyName} reach its goals.`
        : tone === 'casual-cat'
        ? `Thanks for reading my note — I'd be delighted to chat about how I can help ${companyName} keep things running smoothly (minimal keyboard walking promised).`
        : `Thank you for your time and consideration. I welcome the opportunity to discuss how my experience can support ${companyName} as ${roleTitle}.`
    );
  }

  const greeting =
    tone === 'casual-cat'
      ? `Meow ${companyName} Hiring Team,`
      : `Dear ${companyName} Hiring Team,`;

  const parts = [
    headerLines.join('\n'),
    '',
    greeting,
    '',
    paragraphs.join('\n\n'),
    '',
    signOffLines.join('\n'),
  ];

  return parts.join('\n');
}
