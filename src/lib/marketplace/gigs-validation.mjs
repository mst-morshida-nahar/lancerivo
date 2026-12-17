const PACKAGE_TIERS = new Set(['basic', 'standard', 'premium']);
const ORDER_STATUSES = new Set(['requested', 'accepted', 'in_progress', 'delivered', 'revision_requested', 'completed', 'cancelled']);

export function isGigOrderStatus(value) {
  return typeof value === 'string' && ORDER_STATUSES.has(value);
}

function textValue(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function numericValue(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return Number.NaN;
  if (typeof value === 'string' && value.trim() === '') return Number.NaN;
  return Number(value);
}

function result(values, errors) {
  return { values: Object.keys(errors).length === 0 ? values : null, errors };
}

export function validateGigInput(input = {}) {
  const title = textValue(input.title);
  const description = textValue(input.description);
  const category = textValue(input.category);
  const errors = {};

  if (title.length < 8 || title.length > 120) errors.title = 'Use a service title between 8 and 120 characters.';
  if (description.length < 40 || description.length > 4000) errors.description = 'Describe the service in 40 to 4,000 characters.';
  if (category.length < 2 || category.length > 50) errors.category = 'Choose a category between 2 and 50 characters.';

  const tags = [];
  const seenTags = new Set();
  const rawTags = Array.isArray(input.tags) ? input.tags : textValue(input.tags).split(',');
  for (const value of rawTags) {
    const tag = textValue(value);
    const key = tag.toLowerCase();
    if (!tag || seenTags.has(key)) continue;
    if (tag.length > 30) errors.tags = 'Each tag must be 30 characters or fewer.';
    seenTags.add(key);
    tags.push(tag);
  }
  if (tags.length > 10) errors.tags = 'Add no more than 10 tags.';

  const sourcePackages = Array.isArray(input.packages) ? input.packages : [];
  const packages = [];
  const seenTiers = new Set();
  for (const source of sourcePackages) {
    const tier = textValue(source?.tier).toLowerCase();
    const packageTitle = textValue(source?.title);
    const packageDescription = textValue(source?.description);
    const price = numericValue(source?.price);
    const currency = textValue(source?.currency).toUpperCase();
    const deliveryDays = numericValue(source?.deliveryDays);
    const revisions = numericValue(source?.revisions);

    if (!PACKAGE_TIERS.has(tier)) {
      errors.packages = 'Choose a Basic, Standard, or Premium package tier.';
      continue;
    }
    if (seenTiers.has(tier)) errors.packages = 'Package tiers must be unique.';
    seenTiers.add(tier);

    if (packageTitle.length < 4 || packageTitle.length > 80) errors.packages = 'Package titles must be 4 to 80 characters.';
    if (packageDescription.length < 20 || packageDescription.length > 1000) errors.packages = 'Package descriptions must be 20 to 1,000 characters.';
    if (!Number.isFinite(price) || price <= 0 || price > 1000000) errors.packages = 'Package prices must be greater than zero and no more than 1,000,000.';
    if (!/^[A-Z]{3}$/.test(currency)) errors.packages = 'Use a three-letter package currency code.';
    if (!Number.isInteger(deliveryDays) || deliveryDays < 1 || deliveryDays > 365) errors.packages = 'Delivery time must be between 1 and 365 whole days.';
    if (!Number.isInteger(revisions) || revisions < 0 || revisions > 99) errors.packages = 'Revisions must be a whole number from 0 to 99.';

    packages.push({ tier, title: packageTitle, description: packageDescription, price, currency, deliveryDays, revisions });
  }

  if (packages.length < 1 || packages.length > 3) errors.packages = 'Add between 1 and 3 packages.';
  if (!seenTiers.has('basic')) errors.packages = 'A Basic package is required.';

  return result({ title, description, category, tags, packages }, errors);
}

export function validateGigOrderInput(input = {}) {
  const buyerBrief = textValue(input.buyerBrief);
  const errors = {};
  if (buyerBrief.length < 40 || buyerBrief.length > 2000) {
    errors.buyerBrief = 'Describe your requirements in 40 to 2,000 characters.';
  }
  return result({ buyerBrief }, errors);
}

export function validateOrderDeliveryInput(input = {}) {
  const message = textValue(input.message);
  const errors = {};
  if (message.length < 40 || message.length > 3000) {
    errors.message = 'Write a delivery note between 40 and 3,000 characters.';
  }
  return result({ message }, errors);
}

export function canTransitionGigOrder(currentStatus, nextStatus, actor) {
  if (!ORDER_STATUSES.has(currentStatus) || !ORDER_STATUSES.has(nextStatus)) return false;
  if (actor !== 'buyer' && actor !== 'seller') return false;
  if (currentStatus === nextStatus) return false;

  const transitions = {
    requested: {
      seller: new Set(['accepted', 'cancelled']),
      buyer: new Set(['cancelled']),
    },
    accepted: {
      seller: new Set(['in_progress', 'cancelled']),
      buyer: new Set(),
    },
    in_progress: {
      seller: new Set(['cancelled']),
      buyer: new Set(),
    },
    delivered: {
      seller: new Set(),
      buyer: new Set(['revision_requested', 'completed']),
    },
    revision_requested: {
      seller: new Set(['cancelled']),
      buyer: new Set(),
    },
    completed: { seller: new Set(), buyer: new Set() },
    cancelled: { seller: new Set(), buyer: new Set() },
  };

  return transitions[currentStatus][actor].has(nextStatus);
}
