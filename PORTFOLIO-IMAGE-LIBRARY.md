# Portfolio image library

The About page has a simple browser-only image library.

## How to use

1. Open the About page.
2. Click **Upload images** or drag images into the upload area.
3. Your images appear in the gallery and remain available after refreshing the page.
4. Use **Download** to save a copy or **Delete** to remove an image.

Supported formats: JPG, PNG, WEBP and GIF. Maximum size: 2 MB per image.

## Important: where images are stored

Images are saved in this browser's local storage on this device. They are not uploaded to GitHub, a server, or cloud storage. They will not automatically appear on another computer, phone, browser, or in a private/incognito window. Clearing this browser's site data can erase the library, so download copies of important images as a backup.

This is the simple demo/local mode, similar to the default Deniz Kebab demo uploader. It does not require a Supabase project, account, password, or setup.

## What "live mode" means

Live mode stores image files in online cloud storage (for example, Supabase Storage) and saves their public image URLs in a database. After signing in, you can upload from one device and see the same images on another device. It requires a separate portfolio cloud project and secure access rules. The Alihaydar restaurant database must remain separate and untouched.
