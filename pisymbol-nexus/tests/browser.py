import functools, http.server, pathlib, threading
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parents[3]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{srv.server_port}/'
with sync_playwright() as p:
    for kind in (p.chromium, p.firefox, p.webkit):
        try: browser = kind.launch()
        except Exception: print(kind.name, 'NOT RUN (not installed)'); continue
        page = browser.new_page(); errors = []; bad = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        for w in (320, 375, 390, 768, 1024, 1440, 1920):
            page.set_viewport_size({'width': w, 'height': 800})
            for path in ('', 'products/pisymbol-nexus/', 'products/pisymbol-nexus/docs/', 'products/cipher/'):
                page.goto(base + path)
                if page.evaluate('document.documentElement.scrollWidth > innerWidth'): bad.append((w, path))
        page.goto(base + 'products/pisymbol-nexus/')
        page.wait_for_selector('text=Engine ready.')
        for op in range(1, 21):
            page.select_option('#op', str(op)); page.click('#example'); page.click('#execute')
            status = page.inner_text('#status')
            if 'Computed' not in status: print(' op', op, status)
        print(kind.name, 'errors:', errors, 'overflow:', bad); browser.close()
srv.shutdown()
