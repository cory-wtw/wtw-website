# Worth Their Weight — Website

Public website for Worth Their Weight, a Chattanooga, TN 501(c)(3) charity that finds veterans the system missed and connects them and their families to the right help. For VA claims, we point families to the VA's free guides so they can file themselves, with an accredited VSO as the backup.

**Live site:** https://worththeirweight.org

Built for someone in their 70s or 80s on a phone: big type, big buttons, few words. Keep it simple.

## Pages

- `/` home: call, text or email us
- `/how-it-works/` what happens when you call
- `/do-it-yourself/` file a VA claim yourself, step by step
- `/care-packs/` care packs and the Fund a pack button
- `/about/` who we are, board, numbers, how to verify us
- `/meet/` booking page for staff (not linked, noindex)
- `/thank-you/` landing page after a Zeffy gift

## How it's built

- Plain HTML, CSS and JavaScript. No framework, no build step.
- `shared/chrome.css` is the one stylesheet (the analog "field manual" look).
- `shared/header.html` and `shared/footer.html` are loaded into every page by `shared/include.js`.
- Hosted on Netlify; every push to `main` deploys. Redirects and security headers live in `netlify.toml`.

## Local preview

```bash
npx serve .
```

## Contact

help@wtwvets.org · 833-989-8387
