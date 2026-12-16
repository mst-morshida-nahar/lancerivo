const ACCOUNT_TYPES = new Set(['client', 'freelancer', 'both']);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HANDLE_PATTERN = /^[a-z0-9](?:[a-z0-9_-]{1,22}[a-z0-9])$/;

function readText(value) {
  return typeof value === 'string' ? value : '';
}

function invalid(values, errors) {
  return { values: Object.keys(errors).length === 0 ? values : null, errors };
}

export function validateSignUpInput(input = {}) {
  const fullName = readText(input.fullName).trim();
  const email = readText(input.email).trim();
  const password = readText(input.password);
  const accountType = readText(input.accountType);
  const errors = {};

  if (fullName.length < 2 || fullName.length > 80) {
    errors.fullName = 'Enter a name between 2 and 80 characters.';
  }
  if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address.';
  if (password.length < 8) errors.password = 'Use at least 8 characters.';
  if (!ACCOUNT_TYPES.has(accountType)) errors.accountType = 'Choose a valid account type.';

  return invalid({ fullName, email, password, accountType }, errors);
}

export function validateSignInInput(input = {}) {
  const email = readText(input.email).trim();
  const password = readText(input.password);
  const errors = {};

  if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address.';
  if (!password) errors.password = 'Enter your password.';

  return invalid({ email, password }, errors);
}

export function validateProfileInput(input = {}) {
  const displayName = readText(input.displayName).trim();
  const handle = readText(input.handle).trim().toLowerCase();
  const headline = readText(input.headline).trim();
  const countryCode = readText(input.countryCode).trim().toUpperCase();
  const bio = readText(input.bio).trim();
  const rawSkills = readText(input.skills);
  const portfolioUrl = readText(input.portfolioUrl).trim();
  const errors = {};

  if (displayName.length < 2 || displayName.length > 80) {
    errors.displayName = 'Enter a display name between 2 and 80 characters.';
  }
  if (handle && !HANDLE_PATTERN.test(handle)) {
    errors.handle = 'Use 3–24 lowercase letters, numbers, underscores, or hyphens. Start and end with a letter or number.';
  }
  if (headline.length > 120) errors.headline = 'Keep your headline under 120 characters.';
  if (countryCode && !/^[A-Z]{2}$/.test(countryCode)) {
    errors.countryCode = 'Use a two-letter country code, such as US or GB.';
  }
  if (bio.length > 1600) errors.bio = 'Keep your bio under 1,600 characters.';

  const skills = [];
  const seenSkills = new Set();
  for (const value of rawSkills.split(',')) {
    const skill = value.trim();
    const key = skill.toLowerCase();
    if (!skill || seenSkills.has(key)) continue;
    seenSkills.add(key);
    skills.push(skill);
  }
  if (skills.length > 20) errors.skills = 'Add no more than 20 skills.';
  if (skills.some((skill) => skill.length > 40)) errors.skills = 'Each skill must be 40 characters or fewer.';

  if (portfolioUrl) {
    try {
      const parsedUrl = new URL(portfolioUrl);
      if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
        errors.portfolioUrl = 'Use a valid website URL beginning with https:// or http://.';
      }
    } catch {
      errors.portfolioUrl = 'Use a valid website URL beginning with https:// or http://.';
    }
  }

  return invalid({
    displayName,
    handle: handle || null,
    headline,
    countryCode: countryCode || null,
    bio,
    skills,
    portfolioUrl: portfolioUrl || null,
  }, errors);
}
