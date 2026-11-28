# OUR LEGACY 3.8.1 — FUT Minna Postgraduate Yearbook Studio

**School of Science and Technology Education (SSTE)**  
**Department of Industrial and Technology Education**  
**Federal University of Technology, Minna**

A reusable M.Tech and Ph.D digital yearbook with separate academic sessions, approved scholar profiles, secure administrator review, private corrections, yearbook PDFs and individual page exports. Built for Vercel with private Google Sheets + Google Drive storage through Google Apps Script. **Supabase is not required.**

## Version 3.8 — Academic Leadership & Page Studio

**This version adds new page content and requires updating BOTH the Apps Script backend and the GitHub/Vercel website.** It is not a visual-only update.

### What the coordinator can do

- Create an **Academic Leadership** page featuring the Dean, Head of Department and Postgraduate Coordinator, with each person's official name, position, individual portrait and a shared acknowledgement. School/department affiliations are editable rather than assumed.
- Create an **Editorial / Photo Page** for acknowledgements, tributes, commemorative notes, memories or a feature photograph.
- Make each page **draft or published**, edit it later, upload/replace its portraits, or delete it.
- Choose a position: **after cover, after opening, before scholars, after a particular approved scholar, after scholars, before closing, or after closing**. Move pages up or down relative to other pages at the same position.
- Maintain different leadership and editorial pages for **Ph.D vs M.Tech** and each academic session.
- Show the same page order in **online digital flipbook, browser print and official full-book PDF**. Each editorial page gets a separate A4 PDF page, and each scholar still gets exactly one A4 page. Individual scholar PDF exports are unchanged.

**Permissions:** Only the signed-in coordinator can create, change, reorder, upload or delete custom pages. Draft pages and draft portraits are not publicly returned. The established verified-classmate requirement for the full-book PDF and print layout remains in force.

### Upgrade your EXISTING live v3.7 website without losing data

1. **Do not create another spreadsheet, GitHub repository or Vercel project.** Keep your original `YearbookProfiles` and `YearbookEditions` tabs and the private photo folder. Optionally make a backup of the spreadsheet first.
2. Open your bound Google Sheet → **Extensions → Apps Script**. Replace the old editor contents with **the complete** `google-apps-script/Code.gs` from this v3.8 package and Save. Leave the existing `YEARBOOK_API_SECRET` property unchanged.
3. From the Apps Script function dropdown run **`initialiseYearbook`**. Grant required Google permissions if requested. This **creates the third `YearbookPages` tab and its headers automatically**; it does not delete the other tabs or their records. Do **not** paste Page Manager data by hand.
4. In Apps Script choose **Deploy → Manage deployments → [your existing Web app] → Edit (pencil) → Version: New version → Deploy**. Use the same existing `/exec` URL. **Saving code without making a new deployment version does not update the live backend.**
5. Extract the v3.8 ZIP. Upload and commit the **project contents at the root** of the **same GitHub repository** you already connected to Vercel. In particular, include updated `google-apps-script/Code.gs`, `api/admin.js`, `api/public.js`, `assets/app.js`, `assets/styles.css`, `assets/pdf-export.js`, `index.html` and the **new** `assets/page-order.js`. Preserve all folder paths.
6. Let your existing linked Vercel project deploy, then open it and sign in at **Coordinator Access**. Your four environment variables do **not** change (`APPS_SCRIPT_URL`, `APPS_SCRIPT_SECRET`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`).
7. Select the required degree/session → **Page Manager** → **+ Academic Leadership**. Enter the page name, subtitle, the three names and titles, and choose its position. Save the page as a **draft**. Upload the three official portraits, then tick **Publish this page** and save again.
8. Open the digital book, review the page order and print layout, and export a complete PDF **while signed in as coordinator** (or using a valid verified-classmate session). Test an individual scholar PDF separately.

**Consent & accuracy:** Confirm the Dean, Head of Department and Postgraduate Coordinator's correct names/titles, obtain permission to publish portraits and messages, and use genuine photographs rather than fabricated images. A new page does not need to contain invented names or missing photographs to be saved.

**Page limits:** Up to 45 custom pages per edition, with the two included templates. Further custom page types or a fully free-form drag-and-drop page designer would be a separate project.

## Version 3.7 — Luminous Archive (visual refinement)

Historical note: the v3.7 release refined the yearbook aesthetic without changing its backend. **v3.8 adds a new Google Sheets tab and Apps Script endpoints as documented above.**

- Richer luminous-plum hero and book covers, with soft metallic-gold foil highlights and a restrained sheen on hover. No invented institution branding or AI-generated images.
- Open digital yearbook set against deep-plum velvet. The opening statement and other interior pages use warm ivory/vellum hues with thin archival gold rules and realistic inner-page shadows rather than large flat white panels.
- Direction-aware, reduced-motion-friendly page-turn effects replace the simple shake. Arrow-key navigation and previous/next buttons still work.
- Browser print and generated A4 PDFs use matching plum/ivory treatments while retaining **one page per scholar**, permission-controlled contact fields and separate M.Tech and Ph.D books.
- Corrects a pre-existing mobile bug that hid a lone digital book page on small screens.

### Update your already-live v3.6 website

1. Extract the Version 3.7 ZIP, open its `fut-minna-yearbook-studio-v3-7` directory, and commit the **contents** into the **root** of your existing GitHub repository, replacing the corresponding files. Keep the existing repository and Vercel project; do not create a second site.
2. Vercel ordinarily redeploys on a commit to the connected production branch. Confirm the new deployment is Ready, refresh the live website and check Home, Yearbook, a profile page and the A4 print/PDF preview.
3. **Do not change** your Vercel environment variables, Google Sheets tabs, saved API secret or deployed Apps Script for this **v3.6 → v3.7 styling-only** update. The bundled `google-apps-script/Code.gs` is unchanged.
4. Revisit the existing coordinator-managed cover photograph, authentic university crest and opening statement as desired; your saved records and editorial wording are retained.

The live endpoint remains protected. A classmate still needs a valid session for the official full-book PDF export.

## Previously introduced: one-page scholar PDFs and private contact opt-ins

- **One A4 page per scholar**, including a large original portrait, full name, technology option, place of work, short message and opt-in contact directory. No more separate portrait/story PDF pages.
- The complete PDF still runs **cover → opening note → one page per approved scholar → closing page**.
- Each person can save a **single-page PDF** of their own approved profile; a single-page private proof is available before submitting.
- The regular browser-print layout follows the same one-page-per-scholar arrangement.
- The submission journey now has an **optional phone-number field**. Email and matric number are still collected as before.
- Phone/email and matric number appear in public downloadable PDFs **only with the scholar's separate affirmative permission**. The final wizard step has two unchecked boxes: one for phone + email, another for matric number. Without these permissions those fields are not exposed through the public API or PDF. Older records keep those fields private by default.
- Coordinator-assisted entries, direct admin edits and private correction links support phone and these two sharing choices. Confirm permission directly with the scholar before selecting options in the coordinator dashboard.
- The existing digital flipbook, homepage, five-step flow, light/dark toggle, crest upload, group cover, degree/session separation, publication controls and shareable profile links remain intact.


## Previously introduced: Content & Appearance Studio

- **Coordinator-controlled editorial copy per edition:** edit the homepage main headline and introduction, featured quote, story heading and paragraph, the yearbook opening-page title and statement, and the closing-page title and statement. The admin dashboard displays a live preview as changes are typed. Published updates appear in the public website and PDF without editing source code.
- **Photograph frame presets per edition:** classic rectangle, soft rounded corners, circle or arch. You can choose separate shapes for portraits and the cover photograph; the browser-print and one-click downloadable PDF respect these settings. Circular crops may cut out classmates at the edges of group photographs; preview before publication.
- **Existing records are preserved:** the `YearbookEditions` sheet gains additional optional columns when `initialiseYearbook()` runs again. No classmate information needs to be re-entered.
- **What is intentionally not freely editable:** private-data permissions, submission validation, accessibility labels, credential/security messaging and the University's name. Those remain stable to protect contributors.
- This edition's logo and cover image remain editable using the same controls as before. The university crest is not artificially reshaped.

### Upgrading from v3.4

Replace site files and the matching Google Apps Script `Code.gs`; run `initialiseYearbook()` again and publish **a new web-app deployment version** in Google Apps Script. Only then deploy the updated website on Vercel. Each class edition's new copy and shape settings are independent.

## Files

- `index.html` — Website entry point
- `assets/app.js` — User interface, edition/album flows, Page Manager and forms
- `assets/page-order.js` — Shared custom-page positioning for digital, print and PDF exports
- `assets/styles.css` — Responsive website and browser-print styling
- `assets/pdf-export.js` — Direct PDF generator, full books and one-page profiles
- `api/` + `lib/` — Vercel server-side API and security
- `google-apps-script/Code.gs` — Google Sheet + private Google Drive backend
- `.env.example` — Required Vercel environment variables
- `SETUP_START_HERE.txt` — Short activation checklist
- `tests/` — Automated API tests

## Design preview

Open `index.html` in a modern browser. Without backend credentials, the app deliberately shows a visual preview only; classmates cannot submit real records. In demo mode, PDFs contain **illustrative/sample profiles**, not real classmates. You must set up the backend before distributing the website for actual submissions.

## Activate the live backend

1. Create a **private** Google Sheet, e.g. `OUR LEGACY — FUT Minna Yearbooks`.
2. Choose **Extensions → Apps Script**, replace all source with `google-apps-script/Code.gs`, and save.
3. In Apps Script **Project settings → Script properties**, set `YEARBOOK_API_SECRET` to a long, randomly generated private secret.
4. Run the Apps Script function `initialiseYearbook()` once. Grant Google Sheets/Drive permissions. This creates or updates the private `YearbookProfiles`, `YearbookEditions`, and `YearbookPages` sheets and the photo storage folder.
5. Deploy Apps Script as a **Web app**, **Execute as: Me**, **Who has access: Anyone**. Copy its `/exec` URL. The public endpoint is protected by the backend secret and the Vercel API: never place that secret in public HTML/JavaScript.
6. Upload the full website project to Vercel and set these environment variables, as shown in `.env.example`:
   - `APPS_SCRIPT_URL` — Apps Script `/exec` URL
   - `APPS_SCRIPT_SECRET` — same value as script property `YEARBOOK_API_SECRET`
   - `ADMIN_PASSWORD` — separate strong coordinator password
   - `ADMIN_SESSION_SECRET` — separate random secret used for admin cookies
7. Deploy. Open `#/admin` on the live site, sign in, and test adding and approving an **example profile** before sending the submission link to classmates.
8. In the coordinator dashboard use **University Identity** to upload the real FUT Minna crest (shared by every edition), and **Front Cover** to upload a different class group photo for each M.Tech/Ph.D session.

### Upgrading from v3.3 or older

Keep your existing Google Sheet, Google Drive folder and environment variables. Replace the website files and **replace the deployed Apps Script code with the v3.4 `Code.gs`**. Run `initialiseYearbook()` again, then create a **new Apps Script deployment version**. Saving the script without updating its deployed version is not enough. New columns (`phone`, `shareContact`, `shareMatric`) are added without deleting existing classmate rows. Existing records default to **not publishing** private contact/matric details. Use an authorized correction link if a classmate wishes to share them.

## Safety and privacy

- **Public:** Name, technology option, workplace, personal yearbook message, approved portrait. The individual downloadable page is shareable and can be retained by anyone receiving it.
- **Only if individually permitted:** Phone/email and/or matric number. These are optional, off by default, and released through public APIs only when the corresponding permission is true.
- **Private admin:** Full registration information, approval state, notes and edit controls. Google Sheets and Drive must remain private. Do not publish the spreadsheet or Drive image folder.
- **Correction links:** Issued by the coordinator, valid for up to 7 days and one successful update, after which the revised profile returns to approval.
- **Privacy warning:** A downloaded book cannot be recalled after somebody saves or forwards it. Explain this to every contributor before obtaining their permissions.
- **Print quality:** Browser-created PDFs are image-based A4 pages at approximately 200 DPI. They are appropriate for review and keepsake printing; a professional printer should check photograph resolution, trim, bleed, colour space and paper stock before a production print run.

## Final verification

Run `npm test` to check the backend source and `npm run check` for JavaScript syntax. In a connected test environment, submit a photo with/without contact permissions, approve the profile, and verify that the full PDF has **3 + number of approved scholars + number of published custom pages** pages, while each individual scholar PDF has **exactly one page**. Then check a browser-print PDF and test both degree sessions.

**This ZIP is an updated working source project. You must redeploy it to your existing production site; the ZIP itself is not a live update.**


## Version 3.6 — verified classmates only for complete yearbook downloads

The full-book export and browser-print **complete book** are now gated by a server-validated classmate session. Public visitors can still browse published profiles and download **individual scholar pages** (subject to each scholar's sharing permissions). The coordinator can export the full book while signed in.

**Coordinator workflow:** Select M.Tech/Ph.D edition → Edition Settings → *Allow verified classmates to download the full book* → Save. For each **approved** profile, click **Book access link** and share the private invitation with that scholar only. It is valid for seven days, and redeems **once**. When opened, it creates a seven-day, HttpOnly, same-site, signed browser session tied to that approved profile and its exact edition. New invitations invalidate earlier sessions for that scholar. **Revoke book access** immediately invalidates links and sessions for that scholar. Pausing downloads on an edition invalidates its classmate sessions; the coordinator retains access.

**No passwords or matric-number authentication.** Only an admin-approved profile can receive an invitation. Book-access tokens are generated by Vercel using cryptographically secure randomness, and only SHA-256 hashes are stored in the private Google Sheet. The token is removed from the URL after redemption. The signed cookie contains no sensitive profile information. Every access check revalidates approval, publication, session version and edition version on the server.

**Deployment:** Replace BOTH the website and `google-apps-script/Code.gs`. Run `initialiseYearbook()` again to add columns to existing sheets without deleting records, then create a **new Google Apps Script Web App deployment version**. Existing admin environment variables remain valid; no additional paid service is required.

**Security scope:** This controls the website's official *complete-book* export and its print route. Since the digital album and individual published pages remain publicly readable, a determined visitor can still manually save or combine those public pages. Browser-side PDF creation is not a DRM system and downloaded PDFs can be forwarded. To make all classmate material confidential, the public gallery and scholar photos would need to require sign-in as well—this release deliberately preserves your public gallery and individual sharing.

**Do not post invitation links publicly.** Revoke any link shared by mistake. Separate per-scholar permission remains required before phone numbers, email or matric numbers appear in any shareable PDF.


### Maintenance note — 3.8.1

Fixes `initialiseYearbook()` when an existing `YearbookPages` (or another expected tab) is completely blank. The initializer now installs headers safely without requesting a zero-column range, and protects existing rows and headers. Update/redeploy Apps Script; no database recreation is necessary.
