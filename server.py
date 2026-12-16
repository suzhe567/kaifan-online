#!/usr/bin/env python3
"""开饭啦 · 在线一起点菜
零依赖后端：Python 标准库 + SQLite。
本地运行：python3 server.py  -> http://127.0.0.1:8765/?room=home
部署：任意能跑 Python 的云服务器/容器，设置 PORT 环境变量即可。
"""
import json, os, re, sqlite3, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse, parse_qs

ROOT = Path(__file__).resolve().parent
DB = ROOT / "kaifan.db"
PORT = int(os.environ.get("PORT", "8765"))

def db():
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    conn.execute("""CREATE TABLE IF NOT EXISTS orders(
        room TEXT, user_id TEXT, nickname TEXT, items TEXT, note TEXT, updated_at INTEGER,
        PRIMARY KEY(room,user_id))""")
    conn.execute("""CREATE TABLE IF NOT EXISTS comments(
        id INTEGER PRIMARY KEY AUTOINCREMENT, room TEXT, nickname TEXT, text TEXT, created_at INTEGER)""")
    return conn

def clean(s, n):
    return re.sub(r"\s+", " ", str(s or "")).strip()[:n]

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def send_json(self, obj, code=200):
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers(); self.wfile.write(body)
    def read_json(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n > 200_000: raise ValueError("too large")
        return json.loads(self.rfile.read(n) or b"{}")
    def do_GET(self):
        u = urlparse(self.path); q = parse_qs(u.query)
        if u.path in ("/", "/index.html"):
            data = (ROOT / "index.html").read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers(); self.wfile.write(data); return
        if u.path == "/api/state":
            room = clean(q.get("room", ["home"])[0], 40) or "home"
            conn = db()
            orders = [dict(r) for r in conn.execute(
                "SELECT nickname,items,note,updated_at FROM orders WHERE room=? ORDER BY updated_at DESC", (room,))]
            for o in orders: o["items"] = json.loads(o["items"])
            comments = [dict(r) for r in conn.execute(
                "SELECT nickname,text,created_at FROM comments WHERE room=? ORDER BY id DESC LIMIT 50", (room,))]
            conn.close()
            self.send_json({"room": room, "orders": orders, "comments": comments}); return
        if u.path == "/healthz":
            self.send_json({"ok": True}); return
        self.send_json({"error": "not found"}, 404)
    def do_POST(self):
        u = urlparse(self.path)
        try: data = self.read_json()
        except Exception: self.send_json({"error": "bad json"}, 400); return
        room = clean(data.get("room"), 40) or "home"
        nickname = clean(data.get("nickname"), 20)
        if not nickname:
            self.send_json({"error": "请先填昵称"}, 400); return
        conn = db(); now = int(time.time())
        if u.path == "/api/order":
            user_id = clean(data.get("user_id"), 64)
            items = data.get("items") or []
            if not user_id or not isinstance(items, list) or len(items) > 100:
                conn.close(); self.send_json({"error": "bad order"}, 400); return
            clean_items = []
            for it in items:
                name = clean(it.get("name"), 40); qty = int(it.get("qty") or 1)
                if name: clean_items.append({"name": name, "qty": max(1, min(qty, 99))})
            conn.execute("INSERT INTO orders(room,user_id,nickname,items,note,updated_at) VALUES(?,?,?,?,?,?) "
                         "ON CONFLICT(room,user_id) DO UPDATE SET nickname=excluded.nickname,items=excluded.items,"
                         "note=excluded.note,updated_at=excluded.updated_at",
                         (room, user_id, nickname, json.dumps(clean_items, ensure_ascii=False),
                          clean(data.get("note"), 300), now))
            conn.commit(); conn.close(); self.send_json({"ok": True, "count": len(clean_items)}); return
        if u.path == "/api/comment":
            text = clean(data.get("text"), 200)
            if not text:
                conn.close(); self.send_json({"error": "留言不能为空"}, 400); return
            conn.execute("INSERT INTO comments(room,nickname,text,created_at) VALUES(?,?,?,?)",
                         (room, nickname, text, now))
            conn.commit(); conn.close(); self.send_json({"ok": True}); return
        conn.close(); self.send_json({"error": "not found"}, 404)

if __name__ == "__main__":
    db().close()
    print(f"开饭啦在线版: http://127.0.0.1:{PORT}/?room=home")
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
