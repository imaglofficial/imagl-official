IMAGL OFFICIAL — DIGITAL COMMUNITY (VELVET RED / WHITE BRAND EDITION)

IMPORTANT
This is a starter implementation that preserves your existing index.html, style.css and image assets. Supabase credentials are intentionally placeholders. Database-backed features will work only after the SQL and RLS setup below. Do not share your service_role key.

STEP 1 — BACKUP
Download/copy your current GitHub repository before replacing files.

STEP 2 — UPLOAD
Extract this ZIP. Upload the contents (not the outer folder) into the ROOT of your existing GitHub repository. Keep index.html at root and keep the assets folder. Choose replace when GitHub asks. Commit changes. Cloudflare Pages should redeploy.

STEP 3 — SUPABASE CONFIG
Open config.js. Replace PASTE_SUPABASE_PROJECT_URL with Supabase Project URL and PASTE_SUPABASE_ANON_PUBLIC_KEY with the publishable/anon key from Project Settings > API. Never use service_role.

STEP 4 — DATABASE
Supabase > SQL Editor > New query. Paste all of supabase/schema.sql and Run. This creates tables and RLS policies.

STEP 5 — EMAIL AUTH
Supabase > Authentication > URL Configuration: set Site URL to your live Cloudflare website URL. Add that URL and /profile.html to Redirect URLs. Configure email confirmation as desired.

STEP 6 — ADMIN
Admin UI checks the authenticated user's app_metadata.role = admin. Set this role ONLY through a trusted server/admin process or Supabase dashboard user metadata controls if available in your project. Never allow users to set their own admin role. RLS uses the same JWT app_metadata claim. Sign out/in after role changes to refresh the token.

STEP 7 — TEST
1. Open /signup.html and create a test account.
2. Log in at /login.html.
3. Submit a story at /share-story.html; it should be pending and not public.
4. Publish a community post at /community.html.
5. Test /stories.html and /profile.html.
6. Verify unauthenticated visitors cannot read pending stories or private notifications.

FEATURE STATUS / LIMITATIONS
- Working starter flows: email signup/login/logout, story submission with anonymous option and approval state, approved stories gallery, community posting, likes, comments, profile display, notification reading, question submission, voice recording/upload helper, admin story approval UI.
- YouTube page currently links to the channel; latest-video embed/playlist requires your actual channel ID.
- Voice upload requires creating a private Supabase Storage bucket named voice-stories and configuring Storage RLS policies. Do not make private voice submissions publicly readable.
- Admin role assignment and notification creation should be performed securely, not from browser JavaScript.
- Profile editing, avatar upload, comment rendering, likes count, push notifications, password reset, advanced analytics and anti-spam/rate-limits need a subsequent hardening pass before public launch.
- This is not a production security audit. Test RLS in Supabase before inviting the public.


BRAND DESIGN GUARANTEE
All added pages use the same existing IMAGL palette: velvet red (#97001d), deep red (#650014), dark red/near-black (#43000d / #26030a), and white/off-white (#ffffff / #fff8f5). No unrelated blue, green, purple, or orange theme has been introduced. The original logo and founder artwork are retained.
