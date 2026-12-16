import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migrationUrl = new URL(
  '../../../supabase/migrations/202612160004_gigs_orders.sql',
  import.meta.url,
);

test('order insert policy binds the chosen package to the requested gig', async () => {
  const migration = await readFile(migrationUrl, 'utf8');

  assert.match(
    migration,
    /gp\.gig_id\s*=\s*public\.gig_orders\.gig_id/,
    'the policy must compare the package gig_id to the outer order gig_id',
  );
});
