/*
# Create datasets table (single-tenant, no auth)

1. New Tables
- `datasets`
  - `id` (uuid, primary key, auto-generated)
  - `name` (text, not null) - user-visible dataset name
  - `raw_csv` (text, not null) - the original uploaded/pasted data as CSV
  - `operations` (jsonb, not null, default '[]') - ordered list of cleaning operations applied
  - `created_at` (timestamp, default now)
  - `updated_at` (timestamp, default now)

2. Security
- Enable RLS on `datasets`.
- Grant SELECT, INSERT, UPDATE, DELETE to `anon` + `authenticated` so the Data API can reach the table.
- Allow anon + authenticated CRUD because this is a single-tenant tool with intentionally shared data (no sign-in screen).
*/

CREATE TABLE IF NOT EXISTS datasets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  raw_csv text NOT NULL,
  operations jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE datasets ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON datasets TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_datasets" ON datasets;
CREATE POLICY "anon_select_datasets" ON datasets FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_datasets" ON datasets;
CREATE POLICY "anon_insert_datasets" ON datasets FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_datasets" ON datasets;
CREATE POLICY "anon_update_datasets" ON datasets FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_datasets" ON datasets;
CREATE POLICY "anon_delete_datasets" ON datasets FOR DELETE
TO anon, authenticated USING (true);
