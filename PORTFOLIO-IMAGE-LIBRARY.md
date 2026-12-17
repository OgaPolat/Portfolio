# Portfolio online image library

The About page includes two original photographs plus a shared online gallery.

## How it works
- Open About on any phone, tablet or computer to see the same uploaded gallery.
- Sign in with the approved portfolio admin email and password to upload or delete photos.
- Upload multiple JPG, PNG, WEBP or GIF images (up to 10 MB each).
- Files are stored in the separate **Oga Portfolio** Supabase Storage bucket `portfolio-images`; image records live in `public.portfolio_images`.
- The two original photographs remain in the website repository and are always shown.

## Security
The browser uses only the project's public publishable key. No service-role key or database password is placed in website files. Public visitors can read the gallery, but only user IDs added to `public.portfolio_admins` can upload, update or delete. Public signup is not used by the website. Create the owner's Auth user and add that user's UUID to `portfolio_admins` before enabling management.

## Project separation
This is an independent Supabase project. It does not share tables, images, accounts or credentials with Alihaydar or Deniz Kebab.
