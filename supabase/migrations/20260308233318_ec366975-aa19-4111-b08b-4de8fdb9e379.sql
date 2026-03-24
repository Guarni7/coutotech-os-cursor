
-- Create public bucket for OS PDFs
INSERT INTO storage.buckets (id, name, public)
VALUES ('os-pdfs', 'os-pdfs', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload
CREATE POLICY "authenticated_upload_os_pdfs"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'os-pdfs');

-- Allow public read
CREATE POLICY "public_read_os_pdfs"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'os-pdfs');

-- Allow authenticated users to delete their uploads
CREATE POLICY "authenticated_delete_os_pdfs"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'os-pdfs');
