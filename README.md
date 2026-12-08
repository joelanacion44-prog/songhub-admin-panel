# SongHub Admin Panel V2 — GitHub + Vercel

This is a static HTML/CSS/JavaScript admin panel with Vercel serverless API routes. GitHub is used for the content repository and `manifest.json`. The GitHub token is stored only in Vercel environment variables and is never sent to the browser.

## What was verified in the supplied SongHub V5.19.67 ZIP

- `smali/wv.smali` reads a JSON object with a top-level `files` array.
- Each file entry reads these exact keys: `folder` (string), `fileName` (string), `url` (string), and `size` (long integer in bytes).
- `smali/com/songhub/android/SettingsActivity.smali` contains this hard-coded manifest URL:

  `https://raw.githubusercontent.com/jpdcs/SongHub-Android/refs/heads/main/manifest.json`

The panel creates this schema and defaults to the repository above. It does **not** modify or rebuild the APK.

## Important repository ownership check

The APK currently points to `jpdcs/SongHub-Android`. The admin can publish to that exact repository only if the account owner grants you write access and your GitHub token is allowed to write to it. If you do not control that repository, create a repository you own, set `GITHUB_OWNER` and `GITHUB_REPO` to it, then update the hard-coded manifest URL in the authorized Android source and rebuild/sign the APK. Do not assume changing Vercel settings changes the APK's URL.

## 1. Create / prepare the GitHub repository

1. Sign in to GitHub.
2. Confirm you have write permission to `jpdcs/SongHub-Android`, or create a new repository under your own account.
3. The configured branch must exist (default `main`).
4. The manifest will be written to the repository root as `manifest.json`.
5. Uploaded content is written under `downloads/<folder>/<filename>`.

### Fine-grained GitHub token

Create a fine-grained personal access token restricted to the one target repository. Grant **Contents: Read and write**. No organization administration, Actions, or account-wide permissions are needed. Store it only in Vercel. Never paste it into `app.js`, HTML, or a public GitHub file.

## 2. Deploy to Vercel

1. Extract this ZIP.
2. Create a new GitHub repository for the admin website (this can be separate from the SongHub content repository).
3. Push the contents of this folder to that admin repository. Keep `api/`, `index.html`, `app.js`, `styles.css`, `package.json`, and `vercel.json` at the repository root.
4. In Vercel, choose **Add New → Project**, import the admin repository, and deploy with the default settings.
5. In Vercel → Project → Settings → Environment Variables, add:

   | Variable | Value |
   |---|---|
   | `ADMIN_PASSWORD` | A strong unique password for the admin panel |
   | `SESSION_SECRET` | At least 32 random characters |
   | `GITHUB_TOKEN` | Fine-grained token described above |
   | `GITHUB_OWNER` | `jpdcs` if you have access, otherwise your GitHub username |
   | `GITHUB_REPO` | `SongHub-Android` if authorized, otherwise your content repo name |
   | `GITHUB_BRANCH` | `main` |
   | `GITHUB_MANIFEST_PATH` | `manifest.json` |
   | `GITHUB_CONTENTS_DIR` | `downloads` |

6. Redeploy after adding or changing environment variables.

## 3. Upload and publish

- Sign in using `ADMIN_PASSWORD`.
- Choose a content category and upload a file up to 3 MB using the web form.
- The panel commits the file into `downloads/<folder>/` and adds its direct raw GitHub URL to `manifest.json`.
- The manifest publisher can commit the current manifest again.
- For files larger than 3 MB (many SF2, MP3 and video files), use GitHub Desktop or GitHub's web interface to upload the file into `downloads/<folder>/`, push the commit, then use **Register a file uploaded with GitHub Desktop** in the panel. It checks that the file exists in the configured repository, reads its byte size, and adds the correct manifest entry.

The 3 MB web-upload limit is intentional because Vercel serverless request bodies have a small platform limit. GitHub's own file-size and repository limits also apply. For a production library with large media, a dedicated object-storage service is recommended; the downloader can still consume its public direct URLs.

## 4. Manifest format

The output follows the verified app schema:

```json
{
  "files": [
    {
      "folder": "sound",
      "fileName": "ConcertGrand.sf2",
      "url": "https://raw.githubusercontent.com/OWNER/REPO/main/downloads/sound/ConcertGrand.sf2",
      "size": 12345678
    }
  ]
}
```

Folder choices in the panel are `sound`, `songs`, `bgv`, `bgphoto`, and `other`. The downloader's exact category selection logic should be tested on a device before distributing files broadly.

## 5. Verify the Android 404 fix

After the manifest is committed, open the exact raw URL from the APK in a browser. It must return JSON, not GitHub's HTML 404 page. Then test a single small downloadable file and verify its raw URL also opens. Confirm that the folder and filename in the JSON match the app's expected destination behavior.

If the configured repository differs from `jpdcs/SongHub-Android`, the existing APK will continue requesting its original URL until you patch the URL in authorized Android source, rebuild, sign, and install the new APK.

## Security notes

- Do not commit `.env`, GitHub tokens, or passwords.
- Keep the GitHub token repository-scoped with Contents read/write only.
- Use a strong `ADMIN_PASSWORD` and a random `SESSION_SECRET`.
- Vercel environment variables are server-side. Never add the GitHub token to browser JavaScript.
- The session cookie is HttpOnly, Secure, SameSite=Strict, and expires after 8 hours.
