"""Local authoring server for the static MONOMOON guide."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import secrets
import re
import sys
import tempfile
import threading
import shutil
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

from export_site import write_zip


ROOT = Path(__file__).resolve().parents[1] / "map_export"
CONTENT = ROOT / "guides" / "published.js"
PREFIX = "window.MONOMOON_GUIDES = "
TOKEN = secrets.token_urlsafe(32)
LOCK = threading.Lock()


def valid_room_masks(value, rooms):
    if value is None:
        return True
    if not isinstance(value, list) or not 0 < len(value) <= len(rooms):
        return False
    seen = set()
    for room in value:
        if not isinstance(room, list) or len(room) != 2 or not all(type(n) is int for n in room):
            return False
        x, y = room
        if not (0 <= x <= 29 and 0 <= y <= 19) and (x, y) not in {(10, 37), (16, 30)}:
            return False
        if 11 <= x <= 13 and 13 <= y <= 14:
            return False
        if (x, y) not in rooms or (x, y) in seen:
            return False
        seen.add((x, y))
    return True


def valid_path(value, rooms, room_size):
    if not isinstance(value, dict) or not {"name", "color", "lines"} <= value.keys() <= {"name", "nameEn", "color", "lines"}:
        return False
    for name in (value["name"], value.get("nameEn", "")):
        if not isinstance(name, str) or len(name) > 80:
            return False
    if not value["name"].strip() or not isinstance(value["color"], str) or not re.fullmatch(r"#[0-9a-fA-F]{6}", value["color"]):
        return False
    if not isinstance(value["lines"], list) or not value["lines"]:
        return False
    for line in value["lines"]:
        if not isinstance(line, list) or len(line) < 2:
            return False
        previous = None
        for vertex in line:
            if (not isinstance(vertex, list) or len(vertex) not in (4, 5)
                    or not all(type(n) is int for n in vertex[:4])
                    or tuple(vertex[:2]) not in rooms or vertex[:4] == previous
                    or not all(0 <= n < limit for n, limit in zip(vertex[2:4], room_size))):
                return False
            if len(vertex) == 5:
                note = vertex[4]
                if (not isinstance(note, dict) or not note.keys() <= {"text", "textEn"}
                        or not all(isinstance(s, str) and len(s) <= 2000 for s in note.values())
                        or not any(s.strip() for s in note.values())):
                    return False
            previous = vertex[:4]
    return True


def atomic_write(path, data):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as stream:
        temporary = Path(stream.name)
        try:
            stream.write(data)
            stream.flush()
            os.fsync(stream.fileno())
        except BaseException:
            stream.close()
            temporary.unlink(missing_ok=True)
            raise
    try:
        os.replace(temporary, path)
    finally:
        temporary.unlink(missing_ok=True)


class AuthorHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def reply(self, status, value):
        data = json.dumps(value, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def local_host(self):
        return self.headers.get("Host") == f"127.0.0.1:{self.server.server_port}"

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == "/api/export":
            if not self.local_host():
                return self.reply(403, {"error": "请使用本机作者入口导出"})
            with tempfile.TemporaryFile() as archive:
                try:
                    write_zip(archive)
                except (OSError, ValueError) as error:
                    return self.reply(500, {"error": f"导出失败：{error}"})
                self.send_response(200)
                self.send_header("Content-Type", "application/zip")
                self.send_header("Content-Disposition", 'attachment; filename="monomoon-site.zip"')
                self.send_header("Content-Length", str(archive.tell()))
                self.end_headers()
                archive.seek(0)
                shutil.copyfileobj(archive, self.wfile)
        elif path == "/api/author":
            if self.local_host():
                self.reply(200, {"token": TOKEN})
            else:
                self.reply(403, {"error": "请使用终端显示的本机地址"})
        else:
            super().do_GET()

    def do_POST(self):
        if (not self.local_host() or self.headers.get("Origin") != "http://" + self.headers["Host"]
                or self.headers.get("X-Guide-Token") != TOKEN):
            return self.reply(403, {"error": "仅本机作者页面可以发布"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if self.path not in ("/api/image", "/api/publish", "/api/point", "/api/path", "/api/room-masks"):
                return self.reply(404, {"error": "未知操作"})
            if not 0 < length <= (8_000_000 if self.path == "/api/image" else 1_000_000):
                return self.reply(413, {"error": "内容过大，请缩小图片或缩短正文"})
            data = self.rfile.read(length)
            if self.path == "/api/image":
                if not data.startswith(b"\x89PNG\r\n\x1a\n") or data[12:16] != b"IHDR":
                    return self.reply(400, {"error": "需要 PNG 图片"})
                folder = CONTENT.parent / "images"
                folder.mkdir(exist_ok=True)
                name = hashlib.sha256(data).hexdigest() + ".png"
                atomic_write(folder / name, data)
                return self.reply(200, {"name": name})
            request = json.loads(data)
            key, value = request["key"], request["value"]
            with LOCK:
                raw = CONTENT.read_text(encoding="utf8").strip()
                if not raw.startswith(PREFIX) or not raw.endswith(";"):
                    raise OSError("Invalid content file")
                published = json.loads(raw[len(PREFIX):-1])
                if self.path == "/api/point":
                    if not re.fullmatch(r"point/[0-9a-f]{32}", key):
                        return self.reply(400, {"error": "点位格式无效"})
                if self.path == "/api/room-masks":
                    if key != "map/independentRooms" or not valid_room_masks(value, self.server.rooms):
                        return self.reply(400, {"error": "独立遮罩坐标无效，请检查房间位置。"})
                elif self.path == "/api/path":
                    if (not re.fullmatch(r"path/[0-9a-f]{32}", key)
                            or (value is None and request["base"] is None)
                            or (value is not None and not valid_path(value, self.server.rooms, self.server.room_size))):
                        return self.reply(400, {"error": "路径格式无效，请检查名称和折线节点。"})
                elif self.path == "/api/point" and value is None:
                    guide_key = "marker/custom/" + key.removeprefix("point/")
                    if request["base"] is None:
                        return self.reply(400, {"error": "请选择已有的自定义点位"})
                    if key not in published:
                        return self.reply(200, {"value": None})
                    if published.get(guide_key) != request["guideBase"]:
                        return self.reply(409, {"error": "此点位的攻略已有新版，请刷新后再确认删除。"})
                    published.pop(guide_key, None)
                elif self.path == "/api/point":
                    name, room, offset = value["name"], value["room"], value["off"]
                    if (not isinstance(name, str) or not 1 <= len(name.strip()) <= 80
                            or not isinstance(room, list) or len(room) != 2 or not all(type(n) is int for n in room)
                            or tuple(room) not in self.server.rooms
                            or not isinstance(offset, list) or len(offset) != 2 or not all(type(n) is int for n in offset)
                            or not all(0 <= n < limit for n, limit in zip(offset, self.server.room_size))):
                        return self.reply(400, {"error": "请选择地图内的房间并填写点位名称"})
                    value = {"name": name.strip(), "room": room, "off": offset}
                    english_name = request["value"].get("nameEn", "")
                    if not isinstance(english_name, str) or len(english_name.strip()) > 80:
                        return self.reply(400, {"error": "点位格式无效"})
                    if english_name.strip():
                        value["nameEn"] = english_name.strip()
                    if key in published and published[key] == value:
                        return self.reply(200, {"value": value})
                else:
                    custom = key.startswith("marker/custom/") and "point/" + key.removeprefix("marker/custom/") in published
                    fields = {"hint", "walkthrough"} if custom or key in self.server.marker_keys else {"analysis"}
                    allowed_fields = fields | {field + "En" for field in fields}
                    if ((not custom and key not in self.server.allowed_keys) or not isinstance(value, dict)
                            or not fields <= set(value) <= allowed_fields):
                        return self.reply(400, {"error": "目标或内容字段无效"})
                    if not all(isinstance(body, str) and len(body) <= 60000 for body in value.values()):
                        return self.reply(400, {"error": "每栏最多 60000 字符"})
                if published.get(key) != request["base"]:
                    return self.reply(409, {"error": "此条目已有新版。请复制当前改动，刷新后合并。"})
                if value is not None and (self.path != "/api/publish" or any(body.strip() for body in value.values())):
                    published[key] = value
                else:
                    published.pop(key, None)
                atomic_write(CONTENT, (PREFIX + json.dumps(published, ensure_ascii=False, indent=2) + ";\n").encode())
            self.reply(200, {"value": published.get(key)})
        except (KeyError, ValueError, TypeError):
            self.reply(400, {"error": "发布内容格式无效"})
        except OSError:
            self.reply(500, {"error": "无法写入攻略文件，请检查目录与写入权限"})


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    markers = json.loads((ROOT / "interactive/markers.json").read_text(encoding="utf8"))["items"]
    with ThreadingHTTPServer(("127.0.0.1", args.port), AuthorHandler) as server:
        layout = json.loads((ROOT / "interactive/layout.json").read_text(encoding="utf8"))
        server.rooms = {tuple(map(int, key.split(","))) for key in layout["roomCells"]}
        server.room_size = [round(size / layout["scaleZ1"]) for size in layout["roomPx"]]
        server.marker_keys = {"marker/" + marker["noteKey"] for marker in markers}
        server.allowed_keys = server.marker_keys | {f"page/{page}" for page in range(1, 31)}
        print(f"作者入口 http://127.0.0.1:{server.server_port}/interactive/index.html", flush=True)
        server.serve_forever()
