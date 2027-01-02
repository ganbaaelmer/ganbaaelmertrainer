# ganbaaelmertrainer.online

Trainers for single-player PC games. Static site on GitHub Pages, English by default, Mongolian under `/mn/`.

```
├── data/trainers.json     # the only source of truth: games, cheats, texts, files
├── index.html, mn/, trainers/, sitemap.xml, assets/games.css   # built from the data, do not edit
├── admin/                 # admin page
│   ├── admin.js           #   form
│   ├── vault.js           #   sign-in code: keeps the token encrypted in this browser
│   ├── github.js          #   validation, one atomic commit per publish
│   ├── pages.js           #   builds every page from the data
│   └── cover.js           #   resizes covers, picks colours
├── assets/                # i18n.js (all texts), render.js (shared markup), art.js + art/ (backdrops), home.js, page.js, style.css
├── downloads/<game>/      # trainer files and Mongolian language packs
├── tests/test_site.py     # pytest: built pages, links, browser and admin flow
└── tools/build.mjs        # node tools/build.mjs
```

Order: the games stand on the site in the order of `data/trainers.json`; the first one is on the home page's stage. In `/admin/` rows are dragged or moved with the arrows, then **Нийтлэх**.

Add a game: open `/admin/`, press **Trainer нэмэх**, drop in the picture and the file, then **Нийтлэх**.

A game can also have a Mongolian language pack: the `mongol` part of its entry in `data/trainers.json` (**Монгол хэл** in the admin form). It adds a button and a section with steps to the game's page.

First visit on a device: paste a fine-grained GitHub token for this repository (Contents: read and write) and choose a code. The token is kept in that browser, encrypted with the code (`admin/vault.js`), and later visits need only the code. Five wrong codes erase it. The code is never part of the site.

After changing a template by hand run `node tools/build.mjs` and `pytest tests`.
