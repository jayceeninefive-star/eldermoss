# Temporarily archived website content

On December 28, 2026, xkronos.co was changed to show only the Flareline storefront.
Nothing was deleted. The previous home page (including Holdfast, YouTube, and eBay
cards), QuestCraft, Eldermoss, and the previous Flareline page are stored in
`/archive/`. The public storefront does not link to this folder, and the sitemap
does not list it.

Archived HTML pages are marked `noindex, nofollow`. Anyone who knows a direct
archive URL can still open it; this is temporary hiding, not access protection.
Robots.txt allows crawling so search engines can see the noindex tags.

| Previous location | Archived location |
| --- | --- |
| `/eldermoss` | `/archive/eldermoss` |
| `/questcraft` | `/archive/questcraft` |
| `/gallery` | `/archive/gallery` |
| `/hub` | `/archive/hub` |
| `/pack` | `/archive/pack` |
| `/assets` | `/archive/assets` |
| `/index.html` | `/archive/index.html` |
| `/sitemap.xml` | `/archive/sitemap.xml` |
| `/robots.txt` | `/archive/robots.txt` |
| `/favicon.svg` | `/archive/favicon.svg` |
| `/favicon-xkronos.svg` | `/archive/favicon-xkronos.svg` |
| `/favicon-xkronos-32.png` | `/archive/favicon-xkronos-32.png` |
| `/favicon-xkronos-192.png` | `/archive/favicon-xkronos-192.png` |
| `/apple-touch-icon-xkronos.png` | `/archive/apple-touch-icon-xkronos.png` |
| `/flareline/apple-touch-icon.png` | `/archive/flareline/apple-touch-icon.png` |
| `/flareline/favicon-192.png` | `/archive/flareline/favicon-192.png` |
| `/flareline/favicon-32.png` | `/archive/flareline/favicon-32.png` |
| `/flareline/favicon-64.png` | `/archive/flareline/favicon-64.png` |
| `/flareline/favicon.svg` | `/archive/flareline/favicon.svg` |
| `/flareline/flareline.css` | `/archive/flareline/flareline.css` |
| `/flareline/hero-video.js` | `/archive/flareline/hero-video.js` |
| `/flareline/icon-192.png` | `/archive/flareline/icon-192.png` |
| `/flareline/index.html` | `/archive/flareline/index.html` |
| `/flareline/logo-512.png` | `/archive/flareline/logo-512.png` |
| `/flareline/media` | `/archive/flareline/media` |
| `/flareline/pulse-theme.css` | `/archive/flareline/pulse-theme.css` |
| `/flareline/slideshow.js` | `/archive/flareline/slideshow.js` |

The privacy page remains at its original URL, `/flareline/privacy.html`.
Only its three icon references changed.
`/flareline/` currently redirects to the new home page.

## Restore

The complete site immediately before this change is commit `441683efb4eaf2e14ecfbb15031a6965316fb015`.
To restore the entire previous site as a new commit, create a revert of the
storefront commit with `git revert <storefront-commit>`, then push normally.
Never force-push.

To restore one project, copy its files from Git back to their original paths.
For example, QuestCraft:

```sh
git checkout 441683efb4eaf2e14ecfbb15031a6965316fb015 -- questcraft
```

Then:
1. Copy any other assets that project needs from the same commit (for example
   `assets/`, `hub/`, `gallery/`, `pack/`, or the old root icons).
2. Add its link back to the home page or navigation and add its URL to `sitemap.xml`.
3. Once verified, remove the duplicate archived copy only if desired.

Restoring from that commit brings back the original links and indexing settings.
The archived copies have internal links rewritten to work under `/archive/`.
If moving an archived copy back manually, remove its `/archive` path prefix and
remove `noindex`.

GitHub releases and their assets were not changed.
