"""Serve the local BETWEEN US preview with automatic browser refresh."""

from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from urllib.parse import unquote, urlsplit


SITE = Path(__file__).resolve().parent / "dist"
REVISION_PATH = "/__preview_revision"


def revision():
    digest = sha256()
    for path in sorted(SITE.rglob("*")):
        if path.is_file():
            stat = path.stat()
            digest.update(f"{path.relative_to(SITE)}:{stat.st_mtime_ns}:{stat.st_size}\n".encode())
    return digest.hexdigest()[:12]


def refresh_script(current):
    return f"""<script>
(() => {{
  if (window !== window.top) return;
  const revision = "{current}";
  let checking = false;
  async function refresh() {{
    if (checking || document.hidden) return;
    if (document.activeElement?.closest('input, textarea, select, [contenteditable]')) return;
    checking = true;
    try {{
      const response = await fetch("{REVISION_PATH}", {{ cache: "no-store" }});
      if (response.ok && (await response.text()) !== revision) location.reload();
    }} catch {{
      // Try again after the local server is available.
    }} finally {{
      checking = false;
    }}
  }}
  window.addEventListener("focus", refresh);
  document.addEventListener("visibilitychange", refresh);
  window.setInterval(refresh, 2000);
}})();
</script>""".encode()


class PreviewHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_head(self):
        if urlsplit(self.path).path == REVISION_PATH:
            return self.send_bytes(revision().encode(), "text/plain; charset=utf-8")

        # A previous preview instance may have allowed the browser to cache files.
        for header in ("If-Modified-Since", "If-None-Match"):
            if header in self.headers:
                del self.headers[header]

        path = Path(self.translate_path(self.path))
        if path.is_dir() and unquote(urlsplit(self.path).path).endswith("/"):
            path /= "index.html"
        if path.suffix == ".html" and path.is_file():
            html = path.read_bytes().replace(b"</body>", refresh_script(revision()) + b"</body>", 1)
            return self.send_bytes(html, "text/html; charset=utf-8")
        return super().send_head()

    def send_bytes(self, data, content_type):
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        return BytesIO(data)


if __name__ == "__main__":
    handler = partial(PreviewHandler, directory=str(SITE))
    with ThreadingHTTPServer(("127.0.0.1", 4180), handler) as server:
        server.serve_forever()
