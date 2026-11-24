/*
# Update report-photos storage bucket constraints

1. Changes
- Update the `report-photos` storage bucket to restrict allowed MIME types
  to JPEG, PNG, and WebP only (removes GIF).
- Set the file size limit to 5 MB (5,242,880 bytes), down from 10 MB.

2. Security
- No RLS or policy changes. Existing storage policies remain unchanged.
- The tighter MIME and size limits enforce server-side validation on top
  of the client-side checks in the report form.
*/

UPDATE storage.buckets
SET
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'],
  file_size_limit = 5242880
WHERE id = 'report-photos';
