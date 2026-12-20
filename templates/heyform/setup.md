# `APP_HOMEPAGE_URL`

HeyForm builds every internal link and auth redirect from
`HEYFORM_APP_HOMEPAGE_URL`, so it must match how you actually reach the app:

- Local only: `http://localhost:9157`
- LAN: `http://<server-ip>:9157`
- Public / behind LitePod's proxy: `https://forms.example.com`

A mismatch shows up as a login page that reloads without signing you in.

# Secrets

- `HEYFORM_SESSION_KEY` — signs session cookies.
- `HEYFORM_FORM_ENCRYPTION_KEY` — must be **exactly 32 characters**; encrypts
  form submissions.

# Data

MongoDB data is in `heyform_mongo_data`, KeyDB in `heyform_keydb_data`, and
uploaded images in `heyform_assets`. The first account registered is the
instance owner; SMTP can be configured later from the admin settings.

# Upgrading from MongoDB 4.4

The template moved from Percona Server for MongoDB 4.4 to 9.0. MongoDB 9.0
can't open 4.4 data, so an existing deployment fails to start after the update.
Before you redeploy, back up `heyform_mongo_data` with `mongodump`, then restore
the dump into the new 9.0 database with `mongorestore`. A new deployment needs
nothing.
