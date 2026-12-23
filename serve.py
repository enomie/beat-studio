#!/usr/bin/env python3
"""Local server without browser cache. Start: python3 serve.py [port]"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8894
handler = partial(NoCacheHandler, directory=str(Path(__file__).resolve().parent))
print(f"http://localhost:{port}/")
ThreadingHTTPServer(("127.0.0.1", port), handler).serve_forever()
