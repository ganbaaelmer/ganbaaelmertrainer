# ganbaaelmertrainer.online

Trainers for single-player PC games. Static site on GitHub Pages, English by default, Mongolian under `/mn/`.

```
├── data/trainers.json     # the only source of truth: games, cheats, texts, files
├── index.html, mn/, trainers/, sitemap.xml, assets/games.css   # built from the data, do not edit
├── admin/                 # admin page
│   ├── admin.js           #   form
│   ├── github.js          #   validation, one atomic commit per publish
│   ├── pages.js           #   builds every page from the data
│   └── cover.js           #   resizes covers, picks colours
├── assets/                # i18n.js (all texts), render.js (shared markup), art.js + art/ (backdrops), home.js, page.js, style.css
├── downloads/<game>/      # trainer files
├── tests/test_site.py     # pytest: built pages, links, browser and admin flow
└── tools/build.mjs        # node tools/build.mjs
```

Add a game: open `/admin/`, sign in with a fine-grained GitHub token for this repository (Contents: read and write), press **Trainer нэмэх**, then **Нийтлэх**.

After changing a template by hand run `node tools/build.mjs` and `pytest tests`.
