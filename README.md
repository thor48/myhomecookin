# My Home Cookin'

A mobile-friendly front end for a self-hosted [Mealie](https://mealie.io) server.
Friends and family browse, cook from, and add recipes here. Mealie stays on your
home network and handles storage, recipe scraping and accounts.

```
Phone ──https──▶ Cloudflare Tunnel ──▶ this app (Next.js, :3000) ──▶ Mealie (:9000, private)
```

## What's here

- **Sign in** with your Mealie account. The token is kept in an httpOnly cookie.
- **Browse and search** every recipe, with photos served through the app (`/img/[id]`).
- **Recipe page** with an "Adapted from *site*" backlink for imported recipes,
  ingredients you can tick off, tap-to-finish steps, and **Cook mode**, which
  enlarges the text and keeps the screen awake.
- **Add a recipe** three ways:
  - **Website:** paste a link. Mealie scrapes it and saves the source URL.
    Links that were already imported open the existing recipe instead of
    making a duplicate. When Mealie can't find a recipe on the page (or saves
    only an empty shell, which is removed), the app fetches the page itself
    and Claude fills in the form for the person to check before saving. It
    uses one of the same daily AI reads as photo import, and only public
    addresses are fetched (`src/lib/web-page.ts`).
  - **Photo:** snap a recipe card, cookbook page or screenshot (up to 4
    photos). Claude reads it and fills in the form for the person to check
    and fix before saving. Every photo is kept in an "Original recipe card"
    section (tap to enlarge), and the first is the recipe's picture until
    someone adds a photo of the dish. Needs `ANTHROPIC_API_KEY` (see below).
  - **Type it:** for family recipes.
- **Categories:** Breakfast · Dinner / Mains · BBQ & Smokers · Sides &
  Salads · Desserts & Baking (set in `src/lib/site.ts`, created in Mealie automatically the first
  time an admin opens the app). Chips under the search bar filter the list and
  combine with search and Most made. Picking one is the last step before
  saving a website or typed recipe; for photo imports Claude pre-selects one.
  Other Mealie categories on a recipe are left alone.
- **🍳 From the kitchen:** a section at the bottom of each recipe. "I made
  this" logs who made it, when (can be backdated), a note and an optional
  photo; "Comment" is for questions and tips. Newest first; people can edit or
  remove their own posts, admins any. Made-it entries are Mealie timeline
  events (also update Mealie's "last made"); comments are Mealie comments.
  Only made-it entries count toward the **🍳 Made N×** badge on cards and the
  **Most made** sort on the home page. Photos go through `/made-photo/...` for
  signed-in users only.
- **Families:** everyone belongs to one family (a Mealie household). The
  home page, **🏠 My Family**, shows the recipes your family added; **All
  recipes** (`/all`) shows every family's, with each card saying whose it
  is; **Families** (`/families`) lists every family to explore. A recipe
  belongs to the family of whoever added it, and moves with them if they move.
  Members can rename their family from its page. See *Families* below.
- **♥ My Recipes:** a heart on every recipe card and page saves it to that
  person's favorites (stored per person in Mealie). **My Recipes** lists their
  favorites and the recipes they added; switch with the tabs at the top of the
  home page or the footer link.
- **Editing and deleting:** an ✏️ Edit button on recipes you're allowed to
  change. You can edit your own family's recipes; whoever added a recipe can
  delete it; admins can edit and delete any recipe (delete asks for a second
  tap). The app checks this on the server. Mealie also blocks edits from other
  families (its household setting *Lock recipe edits from other households*,
  on by default: leave it on).
  Ingredient and step lines you don't change keep Mealie's original data.
- **Readable amounts:** decimals Mealie stores for imported recipes
  ("2.3333332538605 cups") show as kitchen fractions ("2⅓ cups").
- **Recipe photos:** any recipe page has "Photo of the dish" (replaces the
  main picture) and "Add a card photo" buttons. Card photos are stored as
  Mealie recipe assets and served through `/asset/[id]/[file]`. Mealie serves
  assets without a login, which is one more reason to keep it off the internet.
- **Credits:** a website gets an "Adapted from *site*" backlink. A person or
  book gets "From Aunt Mary" (stored in the recipe's `extras.source_credit`
  in Mealie).
- **Installable** as an app (Add to Home Screen). On Android it also shows up
  in the Share menu, so you can share a recipe page straight into the app.
  The footer has an **Add to Home Screen** button: on Android it opens the
  browser's install prompt; on iPhone it shows the Share → Add to Home Screen steps.
- **Works offline** for recipes you've opened: the service worker keeps a copy
  of the recipe list and each recipe page you view (up to 80) on the phone.
  With no connection you get that copy, or a "You're offline" page listing
  what's saved. Signing out deletes the saved copies.

| Path | File |
|---|---|
| Mealie API client | `src/lib/mealie.ts` |
| Session / auth helpers | `src/lib/session.ts`, `src/proxy.ts`, `src/app/actions.ts` |
| Families (admin token) | `src/lib/mealie-admin.ts`, `src/app/(app)/families/`, `src/components/recipe-browser.tsx` |
| Pages | `src/app/(app)/…`, `src/app/login/` |
| PWA | `src/app/manifest.ts`, `public/icons/`, `src/app/apple-icon.png`, `public/sw.js` (offline copies), `public/offline.html`, `src/components/pwa.tsx` (Add to Home Screen button) |
| Brand: colors, fonts | `src/app/globals.css`, `src/app/layout.tsx` (from `MyHomeCookin_Logo-StyleGuide/`) |
| Background photo | `public/brand/page-bg-*.webp`, by Or Hakim, [free on Unsplash](https://unsplash.com/photos/a-person-cutting-up-vegetables-on-a-cutting-board-S2Eql9vHN3o) (credited in the footer; details in `BACKGROUND_PHOTO`, `src/lib/site.ts`) |
| Brand: logos, app icons | Built from `MyHomeCookin_Logo-StyleGuide/MyHomeCookin_Logo_Primary_Final.png` into `public/brand/` and the icons by `node scripts/make-brand-assets.mjs` |
| Photo import (Claude) | `src/lib/photo-import.ts`, photo tab in `src/app/(app)/add/add-forms.tsx` |

## Run it locally

You need Node 24+ and a Mealie server. To start a throwaway Mealie with Docker:

```bash
docker run -d --name mealie -p 9925:9000 -e ALLOW_SIGNUP=false ghcr.io/mealie-recipes/mealie:v3.31.0
```

Then:

```bash
cp .env.example .env.local   # set MEALIE_URL=http://localhost:9925
npm install
npm run dev
```

Open http://localhost:3000 and sign in with a Mealie account. A new Mealie
starts with `changeme@example.com` / `MyPassword`; change that right away.

## Deploy on Unraid

1. **Mealie:** install it from Community Apps. **Pin the version tag** (e.g.
   `ghcr.io/mealie-recipes/mealie:v3.31.0`, not `latest`), because this app
   depends on Mealie's API. Upgrade on purpose and test after.
2. **The app's image** is built by GitHub Actions on every push to `main`
   (`.github/workflows/docker.yml`) and published as
   `ghcr.io/thor48/myhomecookin:latest` (plus `:sha-<commit>` for rolling back).
3. **Add the container.** Copy `unraid/my-myhomecookin.xml` to
   `/boot/config/plugins/dockerMan/templates-user/` on the Unraid USB, then
   Docker tab → *Add Container* → *Template*: `myhomecookin`. Fill in:
   - **Mealie URL:** `http://<unraid-ip>:9925`
   - **Anthropic API key:** optional, turns on photo import
   - **Web port:** `3080` (or any free port)
4. **Remote access:** in Cloudflare Zero Trust → Networks → Tunnels, add a
   public hostname `myhomecookin.com` → `http://<unraid-ip>:3080` to your
   existing tunnel. Don't add Mealie: it serves photos without a login, so keep
   it on your network and use its own UI there for admin work and backups.
5. **Updating:** push to `main`, wait for the Actions build, then *Check for
   Updates* → *Update* on the container in Unraid.

### Photo import

Add a variable `ANTHROPIC_API_KEY` to the app's container (get one at
https://platform.claude.com). Without it, the Photo tab says it isn't switched
on yet. Photos are shrunk in the browser before upload, then sent to
Anthropic's API to be read. Each photo uses Claude Opus 5.5 and costs a few
cents. Only signed-in users can use it. Let family know their photos go to
Anthropic to be read.

`docker-compose.yml` starts both containers together, for trying the whole
stack on one machine.

## Discord alerts

Set `DISCORD_WEBHOOK_RECIPES` on the container to a Discord channel webhook
(Edit Channel → Integrations → Webhooks → Copy Webhook URL). Each recipe added
in the app posts a card to that channel: the recipe name (linking to it), who
added it, how (website, photo, typed) and where it's from. Re-importing an
existing link doesn't post. Recipes added directly in Mealie's own UI don't
post. Alerts are sent after the page responds, so a slow or down Discord never
delays or breaks saving.

Set `DISCORD_WEBHOOK_ACCOUNT` to a second channel's webhook for join requests
(see below).

Webhook URLs are secrets: keep them in Unraid's container settings (masked)
and `.env.local`, never in the repo.

## Families

Each family is a Mealie household. Everyone already in the cookbook starts in
your existing household (Mealie names it "Family"; rename it from its page in
the app). Mealie allows one family per person.

Families need `MEALIE_ADMIN_TOKEN`: an API token from a Mealie admin account
(in Mealie: avatar → Profile → API Tokens → Generate; copy it, it's shown
once). Add it to the container as a masked variable (it's in the Unraid
template). It's used only on the server, from `src/lib/mealie-admin.ts`, to:

- start a new family from the invite screen (posted to the
  `DISCORD_WEBHOOK_ACCOUNT` channel),
- let everyone invite (new members, and older accounts the first time they try),
- rename families, and list each family's members on its page,
- move people between families (admins, on the Account page). Their recipes
  move with them.

The token can do anything that admin can, so keep it secret, and if it ever
leaks, delete it in Mealie and make a new one. It stops working if that
account is deleted or loses admin. Without it, everyone stays in their
inviter's family and only people with **Can invite** can invite.

## Inviting family

1. Tap **Invite** (bottom bar on phones, top on computers). Everyone can invite.
2. Choose which family they join: yours, or **A new family** (give it a name;
   they start it). Then who it's for (one person, up to 5, or up to 10) and
   tap **Make invite link**. Share it by text or email.
3. They open `https://myhomecookin.com/join?token=…`, enter their name, email
   and a password (8+ characters), and they're signed in. They never see Mealie.

### People asking to join

Anyone can fill in **Ask to join** (`/ask-to-join`, linked from the login page)
with their name, email and how they know you. It posts to the
`DISCORD_WEBHOOK_ACCOUNT` channel with a **Review and approve** link. Open it,
sign in if needed, tap **Approve and make invite**, then **Email invite**
(opens your mail app with their single-use link filled in). The channel gets an
"approved" note. To decline, ignore the request. Approved people join your
family; move them on the Account page if they belong in another.

Nothing is stored: the request details travel in the review link after `#`,
which browsers never send to the server, so they stay out of server and
Cloudflare logs. The form has a hidden bot trap, a minimum fill-in time and a
limit of 3 requests per hour per connection.

Each link stops working once it's used up. With `MEALIE_ADMIN_TOKEN` set, new
accounts can invite right away; without it, tick **Can invite** on them in
Mealie (Settings → Users).
