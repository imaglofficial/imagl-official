IMAGL OFFICIAL — SITE AND ACCOUNT SETUP

1. SITE CODE
Deploy the repository through the existing Cloudflare Pages/Workers setup. The signup, login, password recovery, Contact page, artwork section, and legal pages are static site files.

2. CONTACT INBOX DATABASE
For a new Supabase project, run `schema.sql` first, then apply the migrations in `supabase/migrations/` in timestamp order. For an existing project, apply only migrations that are not already listed in its migration history. Recent migrations `20261218073554_contact_inbox.sql` and `20261218074048_story_status_notifications.sql` add the private IMAGL Mitra inbox, align public story visibility with the live `accepted` status, and create private per-user notifications.

The contact migration creates a private contact-submissions table. Visitors can insert messages; only a signed-in user with app_metadata.role = admin can read or update them. Do not grant public SELECT access. The story/notifications migration also creates an RLS-protected user notification table and allows only admins to insert notifications.

3. EMAIL VERIFICATION CODE
In Supabase Authentication > Email Templates, edit the Confirm signup template:
  Subject: Your IMAGL verification code
  Body: use supabase/email-templates/verification-code.html

The template uses {{ .Token }} so signup sends a one-time code instead of requiring an email-link click. Keep the Supabase token expiry configured in Authentication settings; the email does not assume a fixed expiry.

4. PASSWORD RESET EMAIL
Edit the Password Recovery email template:
  Subject: Reset your IMAGL password
  Body: use supabase/email-templates/password-recovery.html

In Authentication > URL Configuration, set the live Site URL and add this allowed redirect URL:
  https://www.imagl.workers.dev/reset-password.html

Add the exact production hostname used by the site. If you also use a custom domain or preview environment, add its relevant callback URL too.

5. IMAGL SENDER BRANDING
To send from an IMAGL sender name instead of Supabase's default, configure a custom SMTP provider in Supabase Authentication settings. Use a sender address on a domain you own, verify that address with the mail provider, and publish the provider's SPF/DKIM records (and DMARC policy) for that domain. Set the sender name to IMAGL OFFICIAL. Do not put SMTP credentials in config.js or any browser file.

The email HTML includes the IMAGL logo. Gmail's sender avatar is controlled separately by the sending mailbox/provider and Gmail's brand identity rules; an email template cannot force every recipient's Gmail avatar to use the website logo.

6. PRIVATE ADMIN INBOX
The inbox is at /admin.html. It requires the authenticated user's app_metadata.role = admin. Assign this role only through a trusted admin/dashboard process; never from browser JavaScript. Sign out and back in after changing a role so the session token refreshes.

7. CHECK THE FLOWS
- Sign up with an email you control; enter the code on the same page; confirm the account-ready screen.
- Request a password reset, open the email link, and choose a new password.
- Send a test message through Contact Us / IMAGL Mitra. Check that a regular user cannot read contact_submissions, then check that an administrator can read it at /admin.html.
- Confirm an accepted story with public permission appears in Stories, and that users can only see their own notifications.
- Check the homepage animation, artwork strip, footer links, and mobile layout.

Never share Supabase service_role keys or SMTP credentials. The browser uses only the publishable/anon key from config.js.
