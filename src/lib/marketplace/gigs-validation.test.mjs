import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateGigInput,
  validateGigOrderInput,
  validateOrderDeliveryInput,
  canTransitionGigOrder,
} from './gigs-validation.mjs';

const basicPackage = {
  tier: 'basic',
  title: 'Starter landing page',
  description: 'One responsive landing page with clear content and a polished layout.',
  price: '120',
  currency: 'usd',
  deliveryDays: '5',
  revisions: '2',
};

test('gig validation normalizes listing details and keeps unique tags', () => {
  const result = validateGigInput({
    title: '  I will design your SaaS landing page ',
    description: '  I will design a polished SaaS landing page with responsive layouts and a clear conversion-focused visual hierarchy. ',
    category: '  Design & Creative ',
    tags: ' SaaS, UI Design, SaaS, Landing Page ',
    packages: [basicPackage, {
      tier: 'standard',
      title: 'Growth landing page',
      description: 'A larger landing page with additional sections, responsive design, and an expanded revision allowance.',
      price: '240',
      currency: 'USD',
      deliveryDays: '7',
      revisions: '4',
    }],
  });

  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.values, {
    title: 'I will design your SaaS landing page',
    description: 'I will design a polished SaaS landing page with responsive layouts and a clear conversion-focused visual hierarchy.',
    category: 'Design & Creative',
    tags: ['SaaS', 'UI Design', 'Landing Page'],
    packages: [
      { tier: 'basic', title: 'Starter landing page', description: 'One responsive landing page with clear content and a polished layout.', price: 120, currency: 'USD', deliveryDays: 5, revisions: 2 },
      { tier: 'standard', title: 'Growth landing page', description: 'A larger landing page with additional sections, responsive design, and an expanded revision allowance.', price: 240, currency: 'USD', deliveryDays: 7, revisions: 4 },
    ],
  });
});

test('gig validation requires a Basic package and unique supported package tiers', () => {
  const missingBasic = validateGigInput({
    title: 'I will build your API',
    description: 'I will build a secure API with documented endpoints, validation, and tests for your product.',
    category: 'Development',
    packages: [{ ...basicPackage, tier: 'standard' }],
  });
  assert.equal(missingBasic.values, null);
  assert.equal(missingBasic.errors.packages, 'A Basic package is required.');

  const duplicateTier = validateGigInput({
    title: 'I will build your API',
    description: 'I will build a secure API with documented endpoints, validation, and tests for your product.',
    category: 'Development',
    packages: [basicPackage, basicPackage],
  });
  assert.equal(duplicateTier.values, null);
  assert.equal(duplicateTier.errors.packages, 'Package tiers must be unique.');
});

test('gig validation rejects non-positive prices, invalid delivery days, and too many tags', () => {
  const result = validateGigInput({
    title: 'I will build your API',
    description: 'I will build a secure API with documented endpoints, validation, and tests for your product.',
    category: 'Development',
    tags: 'a,b,c,d,e,f,g,h,i,j,k',
    packages: [{
      ...basicPackage,
      price: '0',
      deliveryDays: '1.5',
      revisions: '-1',
    }],
  });

  assert.equal(result.values, null);
  assert.ok(result.errors.packages);
  assert.ok(result.errors.tags);
});

test('gig order validation requires a useful project brief', () => {
  assert.equal(validateGigOrderInput({ buyerBrief: 'Need this.' }).values, null);
  const result = validateGigOrderInput({
    buyerBrief: 'I need a five-page marketing website for a new product launch, including copy placement and mobile layouts.',
  });
  assert.deepEqual(result.errors, {});
  assert.equal(result.values.buyerBrief, 'I need a five-page marketing website for a new product launch, including copy placement and mobile layouts.');
});

test('order delivery validation rejects an empty handoff message', () => {
  assert.equal(validateOrderDeliveryInput({ message: 'Done' }).values, null);
  const result = validateOrderDeliveryInput({
    message: 'The requested landing page is complete. I have included the responsive layout, mobile navigation, and final content sections.',
  });
  assert.deepEqual(result.errors, {});
});

test('gig order transitions enforce seller and buyer responsibilities', () => {
  assert.equal(canTransitionGigOrder('requested', 'accepted', 'seller'), true);
  assert.equal(canTransitionGigOrder('accepted', 'in_progress', 'seller'), true);
  assert.equal(canTransitionGigOrder('delivered', 'revision_requested', 'buyer'), true);
  assert.equal(canTransitionGigOrder('delivered', 'completed', 'buyer'), true);
  assert.equal(canTransitionGigOrder('requested', 'accepted', 'buyer'), false);
  assert.equal(canTransitionGigOrder('in_progress', 'completed', 'seller'), false);
  assert.equal(canTransitionGigOrder('completed', 'in_progress', 'seller'), false);
});
