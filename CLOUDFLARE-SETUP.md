# Cloudflare setup (one time, about 20 minutes)

This puts the site on **timking.org**, sends **www.timking.org** to it, and serves downloads from
**dl.timking.org**. You only do this once.

Only three DNS names are used: `timking.org`, `www` and `dl`.
**Don't change or delete any other DNS record** (such as `slides` or `cguard`).

---

## Step 0. Check the three names are free (2 minutes)

1. Go to https://dash.cloudflare.com and log in.
2. Click **timking.org** in your list of domains.
3. In the left menu, click **DNS** › **Records**.
4. Look for records whose **Name** is exactly `timking.org` (sometimes shown as `@`), `www` or `dl`.

- **None of them there?** Go on to Step 1.
- **One of them is there?** Stop and tell me what it points to (the **Content** column). Don't delete it.
  It may be serving something you still use.

---

## Step 0b. Make `main` the default branch on GitHub (1 minute)

1. Open https://github.com/M2-King/Project-Sharing-Website/settings
2. Under **Default branch**, click the **⇄** (switch) button.
3. Choose **main**, click **Update**, then **I understand, update the default branch**.

`main` is the branch the live site is built from.

---

## Step 1. Put the site on Cloudflare (5 minutes)

Cloudflare now hosts sites like this as a **Worker** (the older "Pages" works the same way, but the
dashboard no longer offers it first). The repo already has the settings file it needs: `wrangler.jsonc`.

1. Go back to the account home (click the Cloudflare logo, top left).
2. In the left menu, click **Workers & Pages** (in newer menus it is under **Compute**).
3. Click **Create application**, then choose **GitHub** (it may say **Import a repository** or
   **Continue with GitHub**).
4. If GitHub asks, allow **Cloudflare Workers and Pages**, pick **Only select repositories**, choose
   **M2-King/Project-Sharing-Website**, and click **Install & Authorize**.
5. Select **Project-Sharing-Website** and fill in:

   | Field | Value |
   |---|---|
   | Project name | `timking` (must be exactly this: it matches `wrangler.jsonc`) |
   | Build command | `npm run build` |
   | Deploy command | `npx wrangler deploy` (usually already filled in) |
   | Root directory | `/` or leave empty |
   | Branch (under advanced settings, if shown) | `main` |

6. Click **Create and deploy** (or **Deploy**). Wait for "Success" (1 to 2 minutes).
7. Open the `timking….workers.dev` link it shows. You should see the site.

From now on, every push to `main` rebuilds the site by itself.

---

## Step 2. Use timking.org and www.timking.org (5 minutes)

1. Open the Worker **timking**, then **Settings** › **Domains & Routes**.
2. Click **Add** › **Custom domain**, type `timking.org`, then **Add domain**.
   Cloudflare adds the DNS record for you.
3. Click **Add** › **Custom domain** again, type `www.timking.org`, **Add domain**.
4. Both show as active after a few minutes. (If Cloudflare says a record already exists, stop and
   tell me. Don't delete it.)

Now make **www** forward to the main address, so there is only one:

5. Go to the account home, click **timking.org**, then in the left menu **Rules** › **Overview**.
6. Click **Create rule** › **Redirect Rule** (if you see templates, you can also pick
   **Redirect from WWW to root** and check it matches the values below).
7. Fill in:

   | Field | Value |
   |---|---|
   | Rule name | `www to timking.org` |
   | Match | **Wildcard pattern** |
   | Request URL | `https://www.timking.org/*` |
   | Then › Target URL | `https://timking.org/${1}` |
   | Status code | `301` |
   | Preserve query string | ticked |

8. Click **Deploy**.

---

## Step 3. A place for downloads: R2 (5 minutes)

1. Go to the account home. In the left menu, click **R2 Object Storage** (under **Storage & databases**
   in newer menus).
2. If this is your first time, Cloudflare asks you to turn on R2 and add a payment method. The free
   plan includes 10 GB of storage and free downloads, so a small site like this costs nothing.
3. Click **Create bucket**.
   - Bucket name: `timking-downloads`
   - Location: **Automatic**
   - Storage class: **Standard**

   Click **Create bucket**.
4. In the bucket, open **Settings**. Find **Custom Domains** (under **Public access**) and click
   **Add** (or **Connect Domain**).
5. Type `dl.timking.org`, click **Continue**, then **Connect Domain**. Wait until it says **Active**.
6. Leave **Public Development URL** (r2.dev) **disabled**.

---

## Step 4. On your PC: log in and upload C Guard (5 minutes)

1. Install **Node.js 22** (LTS, from nodejs.org) and **Git** if you don't have them.
2. Open a terminal (on Windows: **PowerShell**) and run these, one at a time:

   ```bash
   git clone --branch main https://github.com/M2-King/Project-Sharing-Website.git
   ```

   ```bash
   cd Project-Sharing-Website
   ```

   ```bash
   npm ci
   ```

   ```bash
   npx wrangler login
   ```

   The last one opens your browser: log in with the **same Cloudflare account** and click **Allow**.

3. Upload C Guard 1.6.1 (change the path to where your file is):

   ```bash
   npm run app:release -- cguard 1.6.1 "C:\Users\you\Downloads\CGuardSetup.zip" --platform=windows
   ```

   It uploads the file, writes its real size and checksum, and opens the changelog. 1.6.1 is
   already written there, so just close the editor and press **Enter**. It then publishes.

4. After about a minute, open **https://timking.org/apps/cguard** and press **Download**.

---

## Step 5. Feedback to your phone with Bark (2 minutes)

1. In PowerShell, in the project folder, run:

   ```bash
   npx wrangler secret put BARK_KEY
   ```

2. When it asks for the value, paste your Bark key (the part after `https://api.day.app/` in the
   Bark app) and press Enter. For iPhone and iPad, paste both keys separated by a comma.
3. Open https://timking.org/api/status. It should say `"feedback":"on (…)"`.
4. On timking.org, click **反馈 / Feedback** at the bottom of a page and send a test.

Don't put the key under **Settings › Build** in the dashboard: build variables never reach the live site.

---

## Check that everything works

- https://timking.org shows the site.
- https://www.timking.org goes to https://timking.org.
- https://timking.org/zh shows the Chinese version.
- https://timking.org/nothing-here shows the "Page not found" page.
- The C Guard download starts a file download (it doesn't open in the browser).

If any step shows an error, copy the message to me.
