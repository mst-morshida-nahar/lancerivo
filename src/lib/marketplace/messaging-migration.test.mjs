import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migrationUrl = new URL(
  '../../../supabase/migrations/202612160005_messaging_notifications.sql',
  import.meta.url,
);

test('conversation and message policies enforce member-only access', async () => {
  const migration = await readFile(migrationUrl, 'utf8');
  assert.match(migration, /alter table public\.conversation_members enable row level security/);
  assert.match(migration, /conversation_members cm[\s\S]*cm\.member_id = \(select auth\.uid\(\)\)/);
  assert.match(migration, /create policy "Messages are visible to conversation members"/);
  assert.match(migration, /create policy "Conversation members can send their own messages"/);
  assert.match(migration, /new\.sender_id <> \(select auth\.uid\(\)\)/);
});

test('notification policies restrict reads and read-state changes to the recipient', async () => {
  const migration = await readFile(migrationUrl, 'utf8');
  assert.match(migration, /create policy "Recipients can read their notifications"/);
  assert.match(migration, /recipient_id = \(select auth\.uid\(\)\)/);
  assert.match(migration, /grant update \(read_at\) on public\.notifications to authenticated/);
  assert.doesNotMatch(migration, /grant insert on public\.notifications to authenticated/);
});


test('conversation membership policy uses a private helper after the member table exists', async () => {
  const migration = await readFile(migrationUrl, 'utf8');
  const memberTable = migration.indexOf('create table public.conversation_members');
  const conversationPolicy = migration.indexOf('create policy "Conversation members can read participants in their conversations"');
  const helper = migration.indexOf('create function private.is_conversation_member');

  assert.ok(memberTable >= 0 && conversationPolicy > memberTable);
  assert.ok(helper > memberTable && helper < conversationPolicy);
  assert.match(migration, /grant execute on function private\.is_conversation_member\(uuid, uuid\) to authenticated/);
});


test('authenticated recipients receive usage rights for the notification event type', async () => {
  const migration = await readFile(migrationUrl, 'utf8');
  assert.match(migration, /grant usage on type public\.notification_type to authenticated/);
});
