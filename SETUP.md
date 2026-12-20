# Truck Receipts: setup (about 30 minutes, all in a browser)

## 1. Supabase (logins + database)
1. Sign up at supabase.com and click **New project**. Pick a name and a database password (save it). Wait about 2 minutes.
2. Left menu: **SQL Editor** > **New query**. Open `supabase.sql` from this folder, copy everything, paste, click **Run**.
3. **Project Settings > API**. Copy the **Project URL** and the **anon public** key. (Never use the "service_role" key.)
4. Open `index.html` in TextEdit (right-click > Open With > TextEdit), or in GitHub later. Replace `PASTE_SUPABASE_URL` and `PASTE_SUPABASE_ANON_KEY` with the two values, keeping the quotes.
5. **Authentication > Providers > Email**: leave "Confirm email" ON (users must confirm their email address).

## 2. Anthropic (reads the receipts)
1. Go to console.anthropic.com, add $5-10 of credit, and **create an API key**. Copy it.
2. In Settings > Limits, set a monthly spend limit (for example $10).

## 3. GitHub (holds the files)
1. Sign up at github.com, click **New repository**, name it `truck-receipts`, keep it **Private**.
2. Click **uploading an existing file**, drag in everything from this folder (`index.html`, `package.json`, the `api` folder), and click **Commit changes**.
   (If the `api` folder won't drag in, click **Add file > Create new file**, type `api/scan.js` as the name, and paste the contents.)

## 4. Vercel (puts it online)
1. Sign up at vercel.com with your GitHub account. Click **Add New > Project** and import `truck-receipts`.
2. Before clicking Deploy, open **Environment Variables** and add:
   - `ANTHROPIC_API_KEY` = your Anthropic key
   - `SUPABASE_URL` = your Supabase Project URL
   - `SUPABASE_ANON_KEY` = your Supabase anon key
   - `MONTHLY_LIMIT` = `30` (scans per user per month)
3. Click **Deploy**. You get a web address like `truck-receipts.vercel.app`.

## 5. Tell Supabase your web address
**Authentication > URL Configuration**: set **Site URL** to your Vercel address, so confirmation emails link to the right place.

## 6. Try it
Open your address on your phone, create an account, confirm the email, sign in, and scan a receipt. Share the address with other truck owners; each person has their own private account.

## Notes
- Your key and database are never exposed in the page. Only the public Supabase key is, which is meant to be public.
- The built-in email sender in Supabase is limited to a few sign-up emails per hour. Before inviting many people, add a free email service (Resend) under Authentication > SMTP.
- Photos are not stored yet; only the details are. Storing receipt images is a good next step for tax records.
- To use a stronger reader, add `CLAUDE_MODEL` in Vercel (default is the cheapest model).
