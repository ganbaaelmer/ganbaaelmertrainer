"""pip install pytest playwright. Needs Node 20+ and Chrome (CHROME=/path/to/chrome). Nothing here talks to GitHub."""
from __future__ import annotations

import base64, functools, hashlib, http.server, json, os, re, shutil, subprocess, threading
from collections.abc import Iterator
from pathlib import Path
from xml.etree import ElementTree

import pytest
from playwright.sync_api import Page, Route, expect, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
HOST = "https://ganbaaelmertrainer.online"
TRAINERS: list[dict] = json.loads((ROOT / "data/trainers.json").read_text("utf-8"))["trainers"]
FULL: dict = next(t for t in TRAINERS if t.get("mongol") and t.get("video") and not t.get("hidden"))   # a game with everything, wherever the owner has put it
ORDER = [FULL, *(t for t in TRAINERS if t is not FULL)]
CHROME = os.environ.get("CHROME") or shutil.which("google-chrome") or shutil.which("chrome")


def serve(root: Path) -> tuple[http.server.ThreadingHTTPServer, str]:
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *_: object) -> None: ...
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(root)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f"http://127.0.0.1:{srv.server_port}"


@pytest.fixture(scope="session")
def built(tmp_path_factory: pytest.TempPathFactory) -> Path:
    out = tmp_path_factory.mktemp("built")
    subprocess.run(["node", ROOT / "tools/build.mjs", ROOT / "data/trainers.json", out], check=True, capture_output=True)
    return out


@pytest.fixture(scope="session")
def many(tmp_path_factory: pytest.TempPathFactory) -> Iterator[str]:
    """The same site with six made-up games."""
    root = tmp_path_factory.mktemp("many") / "site"
    shutil.copytree(ROOT, root, ignore=shutil.ignore_patterns(".git", "tests"))
    names = [("Neon Harbor", "Epic Games", "city"), ("Orbit Nine", "Steam", "orbit"), ("Whiteout", "GOG", "frost"), ("Ashfall", "Steam", "ember"), ("Өвлийн зам", "Steam", "forest")]
    games = [FULL] + [FULL | {"id": f"g{i}", "title": n, "platform": p, "art": a, "updated": f"2026-01-0{i + 1}"} for i, (n, p, a) in enumerate(names)]
    (root / "data/trainers.json").write_text(json.dumps({"contact": "", "trainers": games}), "utf-8")
    subprocess.run(["node", root / "tools/build.mjs"], check=True, capture_output=True)
    srv, url = serve(root)
    yield url
    srv.shutdown()


@pytest.fixture(scope="session")
def site() -> Iterator[str]:
    srv, url = serve(ROOT)
    yield url
    srv.shutdown()


@pytest.fixture()
def page() -> Iterator[Page]:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
        pg = browser.new_page(viewport={"width": 1366, "height": 768})
        errors: list[str] = []
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.on("dialog", lambda d: d.accept())
        yield pg
        browser.close()
        assert errors == []


def pages(root: Path) -> list[Path]:
    return [root / "index.html", root / "mn/index.html", *sorted(root.glob("trainers/*/index.html")), *sorted(root.glob("mn/trainers/*/index.html"))]


def jpeg_size(path: Path) -> tuple[int, int]:
    b = path.read_bytes(); i = 2; assert b[:2] == b"\xff\xd8"
    while b[i + 1] not in (0xC0, 0xC1, 0xC2): i += 2 + int.from_bytes(b[i + 2:i + 4], "big")
    return int.from_bytes(b[i + 7:i + 9], "big"), int.from_bytes(b[i + 5:i + 7], "big")


def test_pages_match_data(built: Path) -> None:
    for f in (p for p in built.rglob("*") if p.is_file()):
        assert (ROOT / f.relative_to(built)).read_text("utf-8") == f.read_text("utf-8"), f"run node tools/build.mjs ({f.name})"


def test_downloads_match_checksums() -> None:
    for f in [*TRAINERS, *(t["mongol"] for t in TRAINERS if t.get("mongol"))]:
        if f["file"] and (ROOT / "downloads").exists():
            data = (ROOT / f["file"]).read_bytes()
            assert (len(data), hashlib.sha256(data).hexdigest()) == (f["size"], f["sha256"])


def test_seo_and_links() -> None:
    titles: set[str] = set(); urls: set[str] = set()
    for f in pages(ROOT):
        s = f.read_text("utf-8"); path = "/" + str(f.parent.relative_to(ROOT)).strip(".") + "/"; path = path.replace("//", "/")
        title = re.search(r"<title>(.+?)</title>", s)[1]; about = re.search(r'name="description" content="(.+?)"', s)[1]
        assert len(title) <= 75 and len(about) <= 240 and title not in titles; titles.add(title)
        assert s.count("<h1") == 1 and "noindex" not in s and f'rel="canonical" href="{HOST}{path}"' in s; urls.add(HOST + path)
        other = path.replace("/mn/", "/") if path.startswith("/mn/") else "/mn" + path
        assert f'hreflang="{"en" if path.startswith("/mn/") else "mn"}" href="{HOST}{other}"' in s and 'hreflang="x-default"' in s
        share = re.search(r'og:image" content="(.+?)"', s)[1]; assert share.startswith(HOST) and jpeg_size(ROOT / share.removeprefix(HOST + "/")) == (1200, 630) and 'og:image:width" content="1200"' in s
        json.loads(re.search(r'ld\+json">(.+?)</script>', s)[1])
        for link in re.findall(r'(?:href|src)="(/[^"]*)"', s):
            target = ROOT / re.split("[?#]", link)[0].lstrip("/")
            assert target.is_file() or (target / "index.html").is_file(), f"{f}: {link}"
    found = {e.text for e in ElementTree.parse(ROOT / "sitemap.xml").iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")}
    assert found == urls and "Sitemap:" in (ROOT / "robots.txt").read_text() and "noindex" in (ROOT / "admin/index.html").read_text()


def test_home(page: Page, many: str) -> None:
    page.goto(many); assert page.evaluate("document.documentElement.lang") == "en"
    page.keyboard.press("Numpad1"); expect(page.locator('#menu [data-key="1"]')).to_have_attribute("aria-pressed", "true")
    page.keyboard.press("ArrowRight"); expect(page.locator("#pick h2")).to_have_text("Neon Harbor")
    assert page.evaluate("document.documentElement.className") == "g-g0"
    page.click("#pick [data-film]"); expect(page.locator("#film iframe")).to_have_count(1); page.click("#film button"); expect(page.locator("#film iframe")).to_have_count(0)
    page.fill("#find", "orbit"); expect(page.locator("#list .game:visible")).to_have_count(1)
    page.fill("#find", ""); page.click('[data-store="GOG"]'); expect(page.locator("#list .game:visible")).to_have_text([re.compile("Whiteout")])
    page.fill("#find", "nothing"); expect(page.locator("#none")).to_be_visible()


def test_order(page: Page, many: str, site: str) -> None:
    """The order of the data is the order of the site; a visitor can still sort by date or by name."""
    page.goto(f"{site}/mn/"); want = [t["id"] for t in TRAINERS if not t.get("hidden")]; assert page.locator("#rail button").evaluate_all("b => b.map((x) => x.dataset.id)") == want[:12]
    names = lambda: page.locator("#list .game h3").all_inner_texts()  # noqa: E731
    page.goto(many); own = names(); assert own == [FULL["title"], "Neon Harbor", "Orbit Nine", "Whiteout", "Ashfall", "Өвлийн зам"]
    page.click("[data-sort=new]"); assert names() == [FULL["title"], "Өвлийн зам", "Ashfall", "Whiteout", "Orbit Nine", "Neon Harbor"]
    page.click("[data-sort=az]"); assert names() == [FULL["title"], "Ashfall", "Neon Harbor", "Orbit Nine", "Whiteout", "Өвлийн зам"]; page.click("[data-sort=own]"); assert names() == own


@pytest.mark.parametrize("width", [360, 390, 768, 1366, 1920])
def test_no_sideways_scroll(page: Page, many: str, width: int) -> None:
    page.set_viewport_size({"width": width, "height": 800})
    for path in ("/", "/mn/", f"/trainers/{FULL['id']}/", "/admin/", "/404.html"):
        page.goto(many + path); assert page.evaluate("document.documentElement.scrollWidth") <= width, path


def test_coming_soon(page: Page, site: str) -> None:
    """A game without a trainer yet: marked, nothing to download, and its text stays in the left column."""
    soon = [t for t in TRAINERS if t["status"] == "soon"]
    if not soon: pytest.skip("no upcoming game")
    t = soon[0]; page.goto(f"{site}/"); last = page.locator("#list .game", has_text=t["title"]); expect(last).to_contain_text(t["title"]); expect(last).to_contain_text("Coming soon"); expect(last).not_to_contain_text("cheats")
    page.locator(f"#rail [data-id='{t['id']}']").click(); expect(page.locator("#pick h2")).to_have_text(t["title"]); expect(page.locator("#pick [download]")).to_have_count(0); expect(page.locator("#menu")).to_be_hidden()
    box = page.locator("#pick").bounding_box(); head = page.locator(".stage h1").bounding_box(); assert box and head and abs(box["x"] - head["x"]) < 2 and head["y"] < box["y"]
    page.goto(f"{site}/trainers/{t['id']}/"); expect(page.locator(".state")).to_have_text("Coming soon"); expect(page.locator("[download]")).to_have_count(0); expect(page.locator(".specs")).to_have_count(0); assert "undefined" not in page.content()


def test_play(page: Page, site: str) -> None:
    """The little game: keys switch cheats, health runs out without them, and it stops when it is off the screen."""
    refused: list[str] = []; page.on("console", lambda m: refused.append(m.text) if m.type == "error" and "Content Security" in m.text else None)
    page.goto(f"{site}/"); page.keyboard.press("Numpad1"); expect(page.locator("#menu [data-key='1']")).to_have_attribute("aria-pressed", "true")
    page.locator("#try").scroll_into_view_if_needed(); page.get_by_role("button", name="Play", exact=True).click(); expect(page.locator("#veil")).to_be_hidden()
    page.keyboard.press("Numpad2"); page.keyboard.press("3"); on = page.locator("#pad [aria-pressed=true]"); expect(on).to_have_count(2); expect(page.locator("#hint")).to_have_text("No Reload is on.")
    page.locator("#pad [data-key='3']").click(); expect(on).to_have_count(1); expect(page.locator("#hint")).to_have_text("No Reload is off."); page.keyboard.press("NumpadAdd"); expect(page.locator("#hint")).to_have_text("Game speed is 1.25×.")
    for _ in range(3): page.keyboard.press("NumpadAdd")
    expect(page.locator("#veil p")).to_contain_text("You lasted", timeout=60000); expect(page.locator("#hint")).to_contain_text("Press 1 for Unlimited Health")
    page.keyboard.press("Numpad1"); page.get_by_role("button", name="Play again").click(); page.locator("#game").focus(); page.keyboard.down("Space"); page.wait_for_timeout(1500); page.keyboard.up("Space"); expect(page.locator("#veil")).to_be_hidden()
    page.evaluate("scrollTo(0, 0)"); expect(page.locator("#go")).to_have_text("Continue"); assert refused == []


def test_accent_from_picture() -> None:
    """The colour taken from an uploaded picture is never washed out and can always be read."""
    js = """import { accentOf } from './admin/cover.js'; import { contrast } from './admin/github.js'; import { GROUND } from './assets/art.js';
    const px = (list) => new Uint8ClampedArray(list.flatMap(([n, ...c]) => Array.from({ length: n }, () => [...c, 255]).flat()));
    console.log(JSON.stringify([px([[1800, 40, 38, 34], [500, 200, 110, 40]]), px([[2000, 20, 30, 90], [300, 40, 60, 220]]), px([[2300, 120, 120, 120]])].map((p) => [accentOf(p), contrast(accentOf(p), GROUND)])));"""
    out = json.loads(subprocess.run(["node", "--input-type=module", "-e", js], cwd=ROOT, check=True, capture_output=True, text=True).stdout)
    assert all(re.fullmatch(r"#[0-9a-f]{6}", c) and k >= 6 for c, k in out), out; assert out[2][0] == "#ffd93b"
    assert int(out[0][0][1:3], 16) > int(out[0][0][5:7], 16) and int(out[1][0][5:7], 16) > int(out[1][0][1:3], 16)


def test_mongolian(page: Page, site: str) -> None:
    """Every game with a language pack offers it on the home page and explains it on its own page, in both languages."""
    for t in (t for t in TRAINERS if t.get("mongol")):
        for lang, base, button in (("en", "/", "Mongolian language"), ("mn", "/mn/", "Монгол хэл")):
            page.goto(site + base)
            if page.locator(f"#rail [data-id='{t['id']}']").count(): page.locator(f"#rail [data-id='{t['id']}']").click()
            page.locator("#pick").get_by_role("link", name=button).click(); page.wait_for_url(f"**{base}trainers/{t['id']}/#mongol")
            box = page.locator("#mongol"); expect(box.locator(".steps li")).to_have_count(3); expect(box).to_contain_text(t["mongol"]["how"][lang]); expect(box).to_contain_text(t["mongol"]["about"][lang]); expect(box).to_contain_text(t["mongol"]["sha256"])
            assert t["mongol"]["file"] in box.locator("[download]").get_attribute("href") and "undefined" not in page.content()


def test_download_counts(page: Page, many: str, site: str) -> None:
    """Numbers come from the counter; without it, or at zero, nothing is said."""
    first = FULL["id"]; page.goto(f"{site}/"); page.wait_for_timeout(300); expect(page.locator("[data-taken]:visible")).to_have_count(0)
    page.route("**/api/downloads", lambda r: r.fulfill(json={first: {"trainer": 1234, "mongol": 5}, "g2": {"trainer": 2000, "mongol": 0}, "g3": {"trainer": 0, "mongol": 0}}))
    page.goto(f"{many}/"); expect(page.locator("#pick [data-taken]")).to_have_text("1,234 downloads"); expect(page.locator(".total")).to_have_text("Downloaded 3,239 times so far"); expect(page.locator("#list [data-taken]:visible")).to_have_count(2)
    page.click("[data-sort=top]"); expect(page.locator("#list .game").nth(0)).to_contain_text("Whiteout"); expect(page.locator("#list .game").nth(1)).to_contain_text(FULL["title"])
    page.locator("#rail button").nth(1).click(); expect(page.locator("#pick [data-taken]")).to_be_hidden()
    page.goto(f"{site}/mn/trainers/{first}/"); expect(page.locator(".pick [data-taken]")).to_have_text("1,234 удаа татсан"); expect(page.locator("#mongol [data-taken]")).to_have_text("5 удаа татсан")


def test_game_page_actions(page: Page, site: str) -> None:
    """Help after a click on Download, a link to pass on, and a trailer that only calls YouTube when it is asked for."""
    asked: list[str] = []; page.on("request", lambda r: asked.append(r.url) if "youtube" in r.url else None); page.route("**/*youtube*/**", lambda r: r.fulfill(body="")); page.context.grant_permissions(["clipboard-read", "clipboard-write"])
    t = FULL; page.goto(f"{site}/trainers/{t['id']}/"); expect(page.locator(".after:visible")).to_have_count(0)
    with page.expect_download(): page.locator(".pick a[download]").click()
    expect(page.locator(".pick .after")).to_be_visible(); expect(page.locator("#mongol .after")).to_be_hidden()
    page.click("#share"); expect(page.locator("#share")).to_have_text("Link copied"); assert page.evaluate("navigator.clipboard.readText()") == f"{HOST}/trainers/{t['id']}/"
    page.locator(".cue").scroll_into_view_if_needed(); assert asked == []; page.click(".cue"); expect(page.locator("iframe.film")).to_have_count(1); page.wait_for_timeout(200); assert any(t["video"] in u for u in asked)


def test_old_links(page: Page, site: str) -> None:
    page.goto(f"{site}/trainer/?id={FULL['id']}"); page.wait_for_url(f"**/trainers/{FULL['id']}/")


class FakeGitHub:
    """Just enough of the Git Data API, in memory."""

    def __init__(self) -> None:
        self.blobs: dict[str, bytes] = {}; files = {"data/trainers.json": json.dumps({"contact": "", "trainers": ORDER}).encode(), "keep.txt": b"keep", FULL["file"]: b"old"}
        self.trees = {"t0": {k: self.put(v) for k, v in files.items()}}; self.commits = {"c0": "t0"}; self.head = "c0"

    def put(self, data: bytes) -> str:
        sha = hashlib.sha1(data).hexdigest(); self.blobs[sha] = data; return sha

    @property
    def files(self) -> dict[str, str]: return self.trees[self.commits[self.head]]

    def read(self, path: str) -> bytes: return self.blobs[self.files[path]]

    def data(self) -> list[dict]: return json.loads(self.read("data/trainers.json"))["trainers"]

    def __call__(self, route: Route) -> None:
        r = route.request; path = r.url.split("ganbaaelmertrainer", 1)[1]; body = json.loads(r.post_data) if r.post_data else {}; token = r.headers["authorization"].removeprefix("Bearer ")
        def ok(d: dict, status: int = 200) -> None: route.fulfill(status=status, json=d, headers={"access-control-allow-origin": "*"})
        if token == "bad": return ok({"message": "Bad credentials"}, 401)
        if path == "": return ok({"permissions": {"push": token == "good"}})
        if path.startswith("/contents/"): return ok({"sha": self.files["data/trainers.json"], "content": base64.encodebytes(self.read("data/trainers.json")).decode()})
        if path == "/git/ref/heads/main": return ok({"object": {"sha": self.head}})
        if r.method == "GET" and "/commits/" in path: return ok({"tree": {"sha": self.commits[path.rsplit("/", 1)[1]]}})
        if r.method == "GET" and "/trees/" in path: return ok({"tree": [{"path": k, "sha": v} for k, v in self.trees[path.rsplit("/", 1)[1].split("?")[0]].items()]})
        if path == "/git/blobs": return ok({"sha": self.put(base64.b64decode(body["content"]))}, 201)
        if path == "/git/trees":
            tree = dict(self.trees[body["base_tree"]])
            for e in body["tree"]:
                if "content" in e: tree[e["path"]] = self.put(e["content"].encode())
                elif e["sha"] is None: del tree[e["path"]]
                else: tree[e["path"]] = e["sha"]
            self.trees[f"t{len(self.trees)}"] = tree; return ok({"sha": f"t{len(self.trees) - 1}"}, 201)
        if path == "/git/commits": self.commits[f"c{len(self.commits)}"] = body["tree"]; assert body["parents"] == [self.head]; return ok({"sha": f"c{len(self.commits) - 1}"}, 201)
        assert r.method == "PATCH" and body["force"] is False; self.head = body["sha"]; ok({})


CODE = "7319"


def sign_in(page: Page) -> None:
    page.fill("#token", "good"); page.fill("#newcode", CODE); page.click("#login [type=submit]"); expect(page.locator("#panel")).to_be_visible()


def test_admin_code(page: Page, site: str) -> None:
    page.route("https://api.github.com/**", FakeGitHub()); page.goto(f"{site}/admin/"); expect(page.locator("#unlock")).to_be_hidden(); msg = page.locator("#msg")
    for token, message in (("bad", "Token буруу"), ("read", "бичих эрхгүй"), ("ghp_everything", "бүх repo-д")):
        page.fill("#token", token); page.fill("#newcode", CODE); page.click("#login [type=submit]"); expect(msg).to_contain_text(message)
    assert page.evaluate("localStorage.length") == 0
    sign_in(page); page.click("#out"); expect(page.locator("#unlock")).to_be_visible()
    kept = page.evaluate("JSON.stringify([{...localStorage}, {...sessionStorage}])"); assert "good" not in kept and CODE not in kept
    page.fill("#code", CODE); page.keyboard.press("Enter"); expect(page.locator("#panel")).to_be_visible(); page.reload(); expect(page.locator("#panel")).to_be_visible(); page.click("#out")
    for left in (4, 3, 2, 1):
        page.fill("#code", "0000"); page.keyboard.press("Enter"); expect(msg).to_contain_text(f"{left} оролдлого")
    page.fill("#code", "0000"); page.keyboard.press("Enter"); expect(page.locator("#login")).to_be_visible(); assert page.evaluate("localStorage.length") == 0


def test_admin(page: Page, site: str) -> None:
    gh = FakeGitHub(); page.route("https://api.github.com/**", gh); page.goto(f"{site}/admin/")
    sign_in(page)
    done = page.locator("#msg.ok"); first = FULL["id"]
    def publish() -> None: page.click("#publish"); expect(done).to_be_visible(); expect(page.locator("#state")).to_have_text("Бүх өөрчлөлт нийтлэгдсэн")

    page.locator('.grid label:has-text("Trainer-ийн хувилбар") input').fill("9.9")
    page.set_input_files('input[accept=".zip,.exe"]', {"name": "Шинэ Trainer 9.9.zip", "mimeType": "application/zip", "buffer": b"PK" + b"x" * 5000}); expect(page.locator(".drop >> text=Нийтлэхэд бэлэн")).to_be_visible(); publish()
    t = gh.data()[0]; assert t["version"] == "9.9" and gh.read(t["file"])[:2] == b"PK" and t["sha256"] == hashlib.sha256(gh.read(t["file"])).hexdigest()
    assert FULL["file"] not in gh.files and "keep.txt" in gh.files and b"Trainer 9.9" in gh.read(f"trainers/{first}/index.html")

    page.locator("summary", has_text="Монгол хэл").click(); page.set_input_files('input[accept=".exe,.zip"]', {"name": "Mongol 2.0.zip", "mimeType": "application/zip", "buffer": b"PK" + b"y" * 300}); page.locator('.fold[open] label:has-text("Хувилбар") input').fill("2.0"); publish()
    m = gh.data()[0]["mongol"]; assert m["version"] == "2.0" and m["file"].endswith("/Mongol-2.0.zip") and m["sha256"] == hashlib.sha256(gh.read(m["file"])).hexdigest() and gh.data()[0]["file"] == t["file"] and m["file"].encode() in gh.read(f"mn/trainers/{first}/index.html")
    page.click("text=Монгол хэлийг хасах"); publish(); assert "mongol" not in gh.data()[0] and m["file"] not in gh.files and b'id="mongol"' not in gh.read(f"trainers/{first}/index.html")

    page.click("#add"); page.click("#publish"); expect(page.locator("#msg.bad")).to_contain_text("нэр хоосон")
    page.locator('.grid label:has-text("Тоглоомын нэр") input').fill("Test Game 2"); page.click("text=Cheat нэмэх")
    page.locator('.rows label:has-text("Товч") input').first.fill("1"); page.locator('.rows label:has-text("Нэр") input').first.fill("<img src=x onerror=alert(1)>"); publish()
    html = gh.read("trainers/test-game-2/index.html").decode(); assert "<img src=x" not in html and "&lt;img src=x" in html and "mn/trainers/test-game-2/index.html" in gh.files

    page.set_input_files('input[accept="image/*"]', str(ROOT / "assets/art/city.webp")); expect(page.locator("text=Товчны өнгө")).to_be_visible(); publish()
    cover = gh.data()[0]["cover"]; assert gh.read(cover)[8:12] == b"WEBP" and cover.replace(".webp", "-p.webp") in gh.files and gh.read(cover.replace(".webp", "-s.jpg"))[:2] == b"\xff\xd8"
    page.click("text=Trainer устгах"); publish(); assert [k for k in gh.files if "test-game-2" in k] == [] and len(gh.data()) == len(TRAINERS)

    gh.files["data/trainers.json"] = gh.put(gh.read("data/trainers.json") + b"\n"); page.locator('.grid label:has-text("Trainer-ийн хувилбар") input').fill("10"); page.click("#publish")
    expect(page.locator("#msg.bad")).to_contain_text("өөр газраас өөрчлөгдсөн")
    page.click("#out"); expect(page.locator("#unlock")).to_be_visible(); assert page.evaluate("sessionStorage.length") == 0


def test_admin_order(page: Page, site: str) -> None:
    """Games are moved with the arrows and by dragging; nothing changes on the site before it is published."""
    page.set_viewport_size({"width": 1366, "height": 1400})   # the whole list on the screen: no scrolling in the middle of a drag
    gh = FakeGitHub(); page.route("https://api.github.com/**", gh); page.goto(f"{site}/admin/"); sign_in(page)
    rows = page.locator("#items > li"); ids = [t["id"] for t in ORDER]; titles = [t["title"] for t in ORDER]; n = len(ids)
    shown = lambda: [x.split("\n")[0] for x in page.locator("#items .open span").all_inner_texts()]  # noqa: E731
    assert shown() == titles and page.locator("#publish").is_disabled(); expect(rows.first.locator('[data-by="-1"]')).to_be_disabled(); expect(rows.last.locator('[data-by="1"]')).to_be_disabled()
    rows.last.locator('[data-by="-1"]').click(); assert shown() == [*titles[:-2], titles[-1], titles[-2]]; expect(page.locator("#items [aria-current]")).to_contain_text(titles[0])      # the open game stays open
    page.keyboard.press("Enter"); assert shown().index(titles[-1]) == n - 3, "the keyboard stays on the row that was moved"
    page.locator("#items [aria-current]").drag_to(rows.nth(n - 1)); want = [x for x in shown()]; assert want[-1] == titles[0]; expect(page.locator("#edit input").first).to_have_value(titles[0])
    assert [t["id"] for t in gh.data()] == ids; page.click("#publish"); expect(page.locator("#msg.ok")).to_be_visible()
    assert [t["title"] for t in gh.data()] == want and {json.dumps(t, sort_keys=True) for t in gh.data()} == {json.dumps(t, sort_keys=True) for t in ORDER}, "only the order changes"
    assert re.findall(r'data-id="([^"]+)"', gh.read("index.html").decode()) == [t["id"] for t in gh.data() if not t.get("hidden")]
