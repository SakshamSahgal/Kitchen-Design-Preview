import functools
import json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        if self.path.split("?")[0] in ("/__version", "/__health"):
            version = "-".join(
                f"{p.name}:{p.stat().st_mtime_ns}"
                for p in sorted(ROOT.iterdir())
                if p.suffix in (".html", ".js") and p.is_file()
            )
            data = json.dumps({"ready": True, "version": version}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        super().do_GET()


if __name__ == "__main__":
    server = ThreadingHTTPServer(
        ("127.0.0.1", 8765), functools.partial(Handler, directory=str(ROOT))
    )
    print("Kitchen preview ready: http://127.0.0.1:8765", flush=True)
    server.serve_forever()
