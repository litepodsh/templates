Convex runs as two containers: `convex-backend` (the database, your functions and file storage, all in the `convex_data` volume) and `convex-dashboard`. The app's URL opens the dashboard. Two more domains belong to the backend:

- **API** (port 3210): the URL your app and the Convex CLI connect to.
- **HTTP actions** (port 3211): where the routes in your `convex/http.ts` are served.

## Get an admin key

The admin key signs you in to the dashboard and lets the CLI deploy code. In the `convex-backend` terminal, run:

```sh
./generate_admin_key.sh
```

Keep the key private: it has full access to the deployment. Every run prints a new key and the old ones keep working. Changing `CONVEX_INSTANCE_SECRET` or `CONVEX_INSTANCE_NAME` invalidates all of them.

## Connect your project

In your Convex project, put the API URL and the admin key in `.env.local` (don't commit it):

```sh
CONVEX_SELF_HOSTED_URL='https://<API domain>'
CONVEX_SELF_HOSTED_ADMIN_KEY='<admin key>'
```

Then `npm install convex@latest` and run `npx convex dev` or `npx convex deploy` as usual. Your frontend uses the same API URL as its Convex URL. When it is hosted elsewhere (Vercel, Netlify, a LitePod static site), give its build these two variables instead of `CONVEX_DEPLOY_KEY`.

## Things to know

- **HTTPS:** generated domains are plain http. Add your own domains with a certificate to the API and HTTP actions ports before using Convex from other computers: browsers and many clients refuse mixed content, and OAuth providers need https callbacks. The backend gets its new URLs on the next redeploy.
- **Convex Auth:** its CLI setup doesn't support self-hosted deployments. Follow the manual setup at https://labs.convex.dev/auth/setup/manual.
- **Upgrades:** run `npx convex export` before changing the image. The backend migrates its database in place on start and logs `MigrationComplete` when done.
- **Backups:** everything lives in the `convex_data` volume, or in PostgreSQL if you set `CONVEX_POSTGRES_URL`.
- **Telemetry:** the anonymous usage beacon to Convex is off (`CONVEX_DISABLE_BEACON=true`).
