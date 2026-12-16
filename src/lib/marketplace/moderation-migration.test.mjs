import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migrationUrl = new URL(
  '../../../supabase/migrations/202612160006_admin_moderation.sql',
  import.meta.url,
);

test('admin membership is private and never writable through authenticated PostgREST grants', async () => {
  const migration = await readFile(migrationUrl, 'utf8');
  assert.match(migration, /create table private\.admin_members/);
  assert.match(migration, /revoke all on table private\.admin_members from public, anon, authenticated/);
  assert.match(migration, /create function private\.is_admin\(\)[\s\S]*?security definer[\s\S]*?set search_path = ''/);
  assert.match(migration, /where admin_members\.user_id = \(select auth\.uid\(\)\)/);
  assert.match(migration, /grant execute on function public\.is_current_admin\(\) to authenticated/);
  assert.doesNotMatch(migration, /grant (?:insert|update|delete|all) on table private\.admin_members to authenticated/);
});

test('members can submit and read only their own reports while admins can review all reports', async () => {
  const migration = await readFile(migrationUrl, 'utf8');
  assert.match(migration, /create policy "Members can submit reports for themselves"/);
  assert.match(migration, /reporter_id = \(select auth\.uid\(\)\)/);
  assert.match(migration, /create policy "Reporters and admins can read reports"/);
  assert.match(migration, /private\.is_admin\(\)/);
  assert.match(migration, /create policy "Admins can review reports"/);
});

test('admin moderation can hide jobs, gigs, and public profiles only for trusted admins', async () => {
  const migration = await readFile(migrationUrl, 'utf8');
  assert.match(migration, /create policy "Admins can moderate jobs"/);
  assert.match(migration, /create policy "Admins can moderate gigs"/);
  assert.match(migration, /create policy "Admins can hide public profiles"/);
  assert.match(migration, /private\.is_admin\(\)/);
});

test('moderation audit history is admin-readable and append-only', async () => {
  const migration = await readFile(migrationUrl, 'utf8');
  assert.match(migration, /create table public\.moderation_audit/);
  assert.match(migration, /create policy "Admins can read moderation audit"/);
  assert.match(migration, /create function private\.prevent_moderation_audit_mutation\(\)/);
  assert.match(migration, /create trigger moderation_audit_append_only[\s\S]*?before update or delete on public\.moderation_audit/);
  assert.doesNotMatch(migration, /grant (?:insert|update|delete|all) on public\.moderation_audit to authenticated/);
});


test('owners cannot reverse an item hide or closure imposed by admin moderation', async () => {
  const migration = await readFile(migrationUrl, 'utf8');
  assert.match(migration, /create function private\.prevent_reopening_admin_moderated_job\(\)/);
  assert.match(migration, /create function private\.prevent_republishing_admin_moderated_gig\(\)/);
  assert.match(migration, /create function private\.prevent_republishing_admin_hidden_profile\(\)/);
  assert.match(migration, /create trigger jobs_block_moderation_reopen/);
  assert.match(migration, /create trigger gigs_block_moderation_republish/);
  assert.match(migration, /create trigger profiles_block_moderation_republish/);
  assert.match(migration, /moderation_audit[\s\S]*?action = 'job_closed'/);
  assert.match(migration, /moderation_audit[\s\S]*?action = 'gig_paused'/);
  assert.match(migration, /moderation_audit[\s\S]*?action = 'profile_hidden'/);
});


test('admin moderation SQL uses complete dollar-quoted PL/pgSQL function bodies', async () => {
  const migration = await readFile(migrationUrl, 'utf8');
  assert.doesNotMatch(migration, /^as \$$/m);
  assert.doesNotMatch(migration, /^\$;$/m);
  assert.equal((migration.match(/\$\$/g) ?? []).length % 2, 0);
});

test('a later trusted admin restore releases the corresponding owner-side guard', async () => {
  const migration = await readFile(migrationUrl, 'utf8');
  assert.match(migration, /action = 'job_closed'[\s\S]*?action = 'job_reopened'[\s\S]*?restored\.created_at > moderation_event\.created_at/);
  assert.match(migration, /action = 'gig_paused'[\s\S]*?action = 'gig_republished'[\s\S]*?restored\.created_at > moderation_event\.created_at/);
  assert.match(migration, /action = 'profile_hidden'[\s\S]*?action = 'profile_published'[\s\S]*?restored\.created_at > moderation_event\.created_at/);
});
