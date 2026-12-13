"""Serve the precompiled public demo locally, without any extra dependencies."""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import threading
import webbrowser
import argparse
p=argparse.ArgumentParser()
p.add_argument('--port',type=int,default=4200)
p.add_argument('--no-browser',action='store_true')
args=p.parse_args()
root=Path(__file__).resolve().parent/'public'
if not (root/'index.html').exists():
    raise SystemExit('Archive incomplete : public/index.html absent.')
try:
    server=ThreadingHTTPServer(('127.0.0.1',args.port),partial(SimpleHTTPRequestHandler,directory=str(root)))
except OSError as exc:
    raise SystemExit(f'Port indisponible : {exc}. Relancer avec --port 4201.')
url=f'http://127.0.0.1:{args.port}/'
print(f'NOVA Public Demo : {url} — Ctrl+C pour arreter.',flush=True)
if not args.no_browser:
    threading.Timer(.2,lambda:webbrowser.open(url)).start()
try: server.serve_forever()
except KeyboardInterrupt: pass
finally: server.server_close()
