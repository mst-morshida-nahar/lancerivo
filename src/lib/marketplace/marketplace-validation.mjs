const JOB_BUDGET_TYPES = new Set(['fixed', 'hourly']);
const JOB_WORKPLACE_TYPES = new Set(['remote', 'onsite', 'hybrid']);
const CURRENCY_PATTERN = /^[A-Z]{3}$/;

function textValue(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function numericValue(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return Number.NaN;
  if (typeof value === 'string' && value.trim() === '') return Number.NaN;
  return Number(value);
}

function validationResult(values, errors) {
  return { values: Object.keys(errors).length === 0 ? values : null, errors };
}

export function validateJobInput(input = {}) {
  const title = textValue(input.title);
  const description = textValue(input.description);
  const category = textValue(input.category);
  const budgetType = textValue(input.budgetType);
  const budgetMin = numericValue(input.budgetMin);
  const budgetMax = numericValue(input.budgetMax);
  const currency = textValue(input.currency).toUpperCase();
  const workplace = textValue(input.workplace);
  const errors = {};

  if (title.length < 8 || title.length > 120) {
    errors.title = 'Use a job title between 8 and 120 characters.';
  }
  if (description.length < 40 || description.length > 5000) {
    errors.description = 'Describe the project in 40 to 5,000 characters.';
  }
  if (category.length < 2 || category.length > 50) {
    errors.category = 'Choose a category between 2 and 50 characters.';
  }
  if (!JOB_BUDGET_TYPES.has(budgetType)) {
    errors.budgetType = 'Choose a fixed-price or hourly budget.';
  }
  if (!Number.isFinite(budgetMin) || budgetMin <= 0) {
    errors.budgetMin = 'Enter a minimum budget greater than zero.';
  }
  if (!Number.isFinite(budgetMax) || budgetMax <= 0 || (Number.isFinite(budgetMin) && budgetMax < budgetMin)) {
    errors.budgetMax = 'Enter a maximum budget equal to or above the minimum.';
  }
  if (!CURRENCY_PATTERN.test(currency)) errors.currency = 'Use a three-letter currency code, such as USD.';
  if (!JOB_WORKPLACE_TYPES.has(workplace)) errors.workplace = 'Choose remote, onsite, or hybrid work.';

  return validationResult({
    title,
    description,
    category,
    budgetType,
    budgetMin,
    budgetMax,
    currency,
    workplace,
  }, errors);
}

export function validateProposalInput(input = {}) {
  const coverLetter = textValue(input.coverLetter);
  const proposedBudget = numericValue(input.proposedBudget);
  const estimatedDays = numericValue(input.estimatedDays);
  const errors = {};

  if (coverLetter.length < 80 || coverLetter.length > 4000) {
    errors.coverLetter = 'Write a proposal between 80 and 4,000 characters.';
  }
  if (!Number.isFinite(proposedBudget) || proposedBudget <= 0) {
    errors.proposedBudget = 'Enter a proposed budget greater than zero.';
  }
  if (!Number.isInteger(estimatedDays) || estimatedDays < 1 || estimatedDays > 365) {
    errors.estimatedDays = 'Enter an estimated delivery time from 1 to 365 days.';
  }

  return validationResult({ coverLetter, proposedBudget, estimatedDays }, errors);
}
