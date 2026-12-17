import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migrationNames = [
  '202612160001_profiles.sql',
  '202612160002_profile_details.sql',
  '202612160003_jobs_proposals.sql',
  '202612160004_gigs_orders.sql',
  '202612160005_messaging_notifications.sql',
  '202612160006_admin_moderation.sql',
];

const migrationsDirectory = new URL('../../../supabase/migrations/', import.meta.url);
const readmeUrl = new URL('../../../README.md', import.meta.url);
const planUrl = new URL('../../../docs/plans/2026-12-16-lancerivo-v1-implementation-plan.md', import.meta.url);
const latestPreview = 'https://lancerivo-git-feat-v1-foundation-tasnimamin38-4884s-projects.vercel.app';
const latestVerifiedSha = 'f18e829d500a011f3e273087e3655e337617d619';

async function readMigrations() {
  return Promise.all(migrationNames.map(async (name) => ({
    name,
    sql: await readFile(new URL(name, migrationsDirectory), 'utf8'),
  })));
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

test('the six database migrations are present, uniquely versioned, and ordered', async () => {
  const migrations = await readMigrations();
  const versions = migrations.map(({ name }) => name.slice(0, 14));

  assert.equal(new Set(versions).size, migrationNames.length);
  assert.deepEqual(versions, [...versions].sort());
  assert.equal(migrations.length, 6);
});

test('every table created by the migrations has row-level security enabled', async () => {
  const migrations = await readMigrations();
  const allSql = migrations.map(({ sql }) => sql).join('\n');
  const tables = [...allSql.matchAll(
    /create\s+table\s+(?:if\s+not\s+exists\s+)?([a-z0-9_.]+)\s*\(/gi,
  )].map((match) => match[1]);

  assert.ok(tables.length >= 14, 'the marketplace schema should include its expected transactional tables');

  const missing = tables.filter((table) => {
    const pattern = new RegExp(
      'alter\\s+table\\s+' + escapeRegExp(table) + '\\s+enable\\s+row\\s+level\\s+security\\s*;',
      'i',
    );
    return !pattern.test(allSql);
  });

  assert.deepEqual(missing, [], 'every public or private application table must enable RLS');
});

test('every SECURITY DEFINER function pins search_path and revokes default execution', async () => {
  const migrations = await readMigrations();
  const failures = [];
  const publicDefiners = [];

  for (const migration of migrations) {
    const functionPattern = /create\s+function\s+([a-z0-9_.]+)\s*\(([\s\S]*?)\)\s*returns[\s\S]*?as\s+\$\$([\s\S]*?)\$\$;/gi;

    for (const match of migration.sql.matchAll(functionPattern)) {
      const name = match[1];
      const definition = match[0];
      if (!/security\s+definer/i.test(definition)) continue;

      if (!/set\s+search_path\s*=\s*''/i.test(definition)) {
        failures.push(name + ': missing an empty search_path');
      }

      const revokePattern = new RegExp(
        'revoke\\s+all\\s+on\\s+function\\s+' + escapeRegExp(name) +
        '\\s*\\([\\s\\S]*?\\)\\s+from\\s+public\\s*,\\s*anon\\s*,\\s*authenticated\\s*;',
        'i',
      );
      if (!revokePattern.test(migration.sql)) {
        failures.push(name + ': default PUBLIC/anon/authenticated execution was not revoked');
      }

      if (name.startsWith('public.')) publicDefiners.push(name);
    }
  }

  assert.deepEqual(failures, []);
  assert.deepEqual(publicDefiners.sort(), [
    'public.is_current_admin',
    'public.review_moderation_report',
  ]);
});

test('all SQL dollar-quoted function bodies are balanced', async () => {
  const migrations = await readMigrations();
  for (const migration of migrations) {
    const count = (migration.sql.match(/\$\$/g) ?? []).length;
    assert.equal(count % 2, 0, migration.name + ' contains an incomplete dollar-quoted SQL body');
  }
});

test('README and implementation plan point to the latest verified preview and build', async () => {
  const [readme, plan] = await Promise.all([
    readFile(readmeUrl, 'utf8'),
    readFile(planUrl, 'utf8'),
  ]);

  for (const [name, content] of [['README', readme], ['implementation plan', plan]]) {
    assert.ok(content.includes(latestPreview), name + ' must use the stable branch preview alias');
    assert.ok(content.includes(latestVerifiedSha), name + ' must identify the verified source commit');
    if (name === 'README') {
      assert.match(content, /64\s+tests\s+(?:passing|passed)|64 tests,?\s+0 failed/i, 'README must state the latest verified test count');
    } else {
      assert.match(content, /64 tests/i, 'implementation plan must record the release-readiness suite size');
    }
  }
});
