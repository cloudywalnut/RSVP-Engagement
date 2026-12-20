# Engagement RSVP

Personal RSVP links for each guest, plus a family dashboard at `/admin`.

## Run locally

    npm install
    cp .env.example .env.local   # then set your username and password
    npm run dev

## Guest list

There is one guest list, `data/guests.json`. It can be edited by hand or from the
**Invitees** tab in `/admin`.

## Deploy to Netlify

1. Push to a **private** repo and import it in Netlify. The build settings come from `netlify.toml`.
2. Add `ADMIN_USERNAME` and `ADMIN_PASSWORD` under Site configuration > Environment variables.
3. Deploy.

A live Netlify site can't write to its own files, so it uses Netlify Blobs, which
needs no setup. It starts from `data/guests.json`, and the first change in `/admin`
saves the whole list to a blob. **From then on the live list is the one in `/admin`:**
hand edits to the file reach the live site only until that first change.

RSVP answers are always kept per guest, in Blobs live and in `.data/` locally, so two
guests answering at once can't overwrite each other.
