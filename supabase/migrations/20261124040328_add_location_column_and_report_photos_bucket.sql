/*
# Add location column and storage bucket for rescue report photos

## Changes

### 1. New column on rescue_requests
- `location` (text, nullable) — human-readable location description
  (e.g. "12th Main, Indiranagar"). The existing latitude/longitude
  columns remain for future geolocation features.

### 2. Storage bucket
- `report-photos` — public-read bucket for animal rescue report photos.
  Photos are uploaded by authenticated users and visible to anyone
  (volunteers, admins, and the public landing page need to see them).

### 3. Storage policies on storage.objects
- SELECT: anyone can read objects in report-photos (public rescue photos).
- INSERT: authenticated users can upload only to their own folder
  (report-photos/{user_id}/...).
- UPDATE/DELETE: only the object owner or admins can modify/delete.

### 4. Grant
- Grants on rescue_requests are already in place; no changes needed.
*/

ALTER TABLE public.rescue_requests
  ADD COLUMN IF NOT EXISTS location text;

-- Create the report-photos storage bucket (public read)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'report-photos',
  'report-photos',
  true,
  10485760, -- 10 MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- Allow anyone to read report photos (public)
DROP POLICY IF EXISTS "report_photos_public_read" ON storage.objects;
CREATE POLICY "report_photos_public_read"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'report-photos');

-- Allow authenticated users to upload to their own folder
DROP POLICY IF EXISTS "report_photos_owner_upload" ON storage.objects;
CREATE POLICY "report_photos_owner_upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'report-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow owners to update their own photos
DROP POLICY IF EXISTS "report_photos_owner_update" ON storage.objects;
CREATE POLICY "report_photos_owner_update"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'report-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'report-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow owners to delete their own photos
DROP POLICY IF EXISTS "report_photos_owner_delete" ON storage.objects;
CREATE POLICY "report_photos_owner_delete"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'report-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);