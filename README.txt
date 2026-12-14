IMAGL OFFICIAL — UPDATED WEBSITE FILES

WHAT'S INCLUDED
- index.html: website content, original logo, founder section, and page sections
- style.css: responsive velvet-red and white visual theme
- config.js: Supabase connection settings
- app.js: story submission and community feed logic
- assets/imagl-official-logo.jpeg: supplied IMAGL OFFICIAL logo
- assets/founder-neeraj-banner.jpeg: supplied I AM A GOOD LISTENER / Host Neeraj artwork

WHAT WAS UPDATED
- Added the supplied logo to the website header and footer.
- Added the supplied logo as the browser favicon / touch icon.
- Added a Founder section for Host Neeraj using the supplied banner artwork.
- Added About the Host, Mission, and Vision text based only on the project purpose already provided.
- Preserved the existing story submission and community code and the red/white visual direction.

GITHUB UPDATE
1. Extract this ZIP.
2. In your existing GitHub repository, upload/replace index.html, style.css, and README.txt.
3. Upload the entire assets folder, keeping both image filenames and the assets folder path exactly as shown.
4. Keep your existing config.js and app.js unchanged unless you need to update Supabase settings. The copies in this ZIP are included for completeness.
5. Commit the changes. Cloudflare should start a new deployment from the connected repository.

SUPABASE CONNECTION
- config.js contains placeholders. Replace them with your Supabase Project URL and anon/public key if you have not already done so.
- NEVER put the service_role key in a public website.

DATABASE EXPECTATIONS
The stories table should have: name, contact_email, title, body, youtube_permission, status.
The posts table should have: content, created_at (timestamp with time zone, default now()).

SECURITY
Configure Supabase Row Level Security carefully. Public story submissions should be INSERT-only; do not allow public SELECT of private stories. Public community posting can attract spam; add moderation or rate-limiting before promoting widely.
