import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapGigRecordForInsert,
  mapGigPackageRecordsForInsert,
  mapGigOrderRecordForInsert,
  mapOrderDeliveryRecordForInsert,
} from './gigs-persistence.mjs';

test('gig insert mapping uses the authenticated freelancer id and database-owned draft status', () => {
  assert.deepEqual(mapGigRecordForInsert('seller-1', {
    title: 'I will design your SaaS landing page',
    description: 'I will design a polished SaaS landing page with responsive layouts and a clear conversion-focused visual hierarchy.',
    category: 'Design & Creative',
    tags: ['SaaS', 'UI Design'],
  }), {
    freelancer_id: 'seller-1',
    title: 'I will design your SaaS landing page',
    description: 'I will design a polished SaaS landing page with responsive layouts and a clear conversion-focused visual hierarchy.',
    category: 'Design & Creative',
    tags: ['SaaS', 'UI Design'],
  });
});

test('package insert mapping attaches every tier to the new gig', () => {
  const records = mapGigPackageRecordsForInsert('gig-1', [{
    tier: 'basic',
    title: 'Starter',
    description: 'One responsive landing page with clear content and a polished layout.',
    price: 120,
    currency: 'USD',
    deliveryDays: 5,
    revisions: 2,
  }]);
  assert.deepEqual(records, [{
    gig_id: 'gig-1',
    tier: 'basic',
    title: 'Starter',
    description: 'One responsive landing page with clear content and a polished layout.',
    price: 120,
    currency: 'USD',
    delivery_days: 5,
    revisions: 2,
  }]);
});

test('order mapping derives buyer identity from the verified server session', () => {
  assert.deepEqual(mapGigOrderRecordForInsert('buyer-1', 'gig-1', 'package-1', {
    buyerBrief: 'I need a five-page marketing website for a new product launch, including copy placement and mobile layouts.',
  }), {
    buyer_id: 'buyer-1',
    gig_id: 'gig-1',
    package_id: 'package-1',
    buyer_brief: 'I need a five-page marketing website for a new product launch, including copy placement and mobile layouts.',
  });
});

test('delivery mapping derives seller identity from the verified server session', () => {
  assert.deepEqual(mapOrderDeliveryRecordForInsert('order-1', 'seller-1', {
    message: 'The requested landing page is complete. I have included the responsive layout, mobile navigation, and final content sections.',
  }), {
    order_id: 'order-1',
    seller_id: 'seller-1',
    message: 'The requested landing page is complete. I have included the responsive layout, mobile navigation, and final content sections.',
  });
});
