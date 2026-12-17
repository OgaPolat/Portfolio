# Portfolio image library setup

The About page now contains a private image library with the same simple workflow as the Deniz Kebab admin uploader: sign in, upload photos from your device, browse them, copy an image URL, or delete an image.

## One-time setup

This portfolio is a static GitHub Pages site, so uploaded images need a separate cloud storage service. The implementation uses Supabase Storage and does not use browser-only storage.

1. Use a **dedicated Supabase project for the portfolio**. Do not use the Alihaydar restaurant database for portfolio photos.
2. In that project's SQL Editor, run the contents of `portfolio-library-setup.sql`.
3. In Supabase Authentication, create the staff login account you want to use.
4. Copy that user's UUID from Authentication → Users. In the SQL Editor, run:
   ```sql
   insert into public.portfolio_staff (user_id)
   values ('PASTE-THE-USER-UUID-HERE');
   ```
5. In Project Settings → API Keys, copy the Project URL and a **publishable** key. Put them into `portfolio-config.js`:
   ```js
   window.PORTFOLIO_CONFIG = Object.freeze({
     supabaseUrl: 'https://YOUR-PROJECT-REF.supabase.co',
     publishableKey: 'sb_publishable_...'
   });
   ```
6. Commit the config file to `main`. The publishable key is intended for browser use; **never put a secret/service_role key in this file**.

## How it works

- Staff sign in with Supabase Auth.
- The browser uploads directly to the `portfolio-media` bucket.
- Only user IDs added to `portfolio_staff` can list, upload, or delete images.
- The bucket is public-read so portfolio images can be displayed by URL; its management operations remain protected.
- Images are limited to JPG, PNG, WEBP and GIF, up to 10 MB each.
- The library supports multi-file upload, drag and drop, copy URL, and delete.

The library stays disabled until the Supabase project is configured. This is intentional: it avoids a fake upload experience that loses files after a refresh.
