IMAGL OFFICIAL — WEBSITE FILES

WHAT'S INCLUDED
- index.html: website content and sections
- style.css: responsive red velvet-inspired visual theme
- config.js: Supabase connection settings
- app.js: story submission and community feed logic

IMPORTANT DESIGN NOTE
This version follows the available description of your channel branding: deep velvet red, subtle textured background, bold white typography, and a consistent red/white identity. The original banner/profile image files were not available in this chat, so this is a careful recreation rather than a pixel-perfect copy.

UPLOAD TO GITHUB
1. Download and unzip this ZIP on a computer, or use an iPhone file manager that can unzip files.
2. Open your GitHub repository.
3. Choose Add file > Upload files.
4. Upload the five files from this folder and commit the changes.

SUPABASE CONNECTION
1. Open config.js.
2. Replace PASTE_YOUR_SUPABASE_PROJECT_URL_HERE with your Supabase Project URL.
3. Replace PASTE_YOUR_SUPABASE_ANON_PUBLIC_KEY_HERE with your Supabase anon/public key.
4. Never use the service_role key in browser code.

DATABASE EXPECTATIONS
The stories table should have:
- name (text)
- contact_email (text)
- title (text)
- body (text)
- youtube_permission (boolean)
- status (text)

The posts table should have:
- content (text)
- created_at (timestamp with time zone, default now())

SECURITY
Before publishing, configure Supabase Row Level Security policies carefully. The public website must not expose private story submissions. Allow public INSERT for story submissions, but do not allow public SELECT of stories. For posts, only allow the public actions you intentionally want. Instant public posting can attract spam; add moderation or rate-limiting before promoting the site widely.
