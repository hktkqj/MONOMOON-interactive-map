"""导出 MONOMOON 只读站点，默认使用无损图片优化。"""
import argparse
import hashlib
import io
import json
import os
import re
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile


PROJECT = Path(__file__).resolve().parents[1]
ROOT = PROJECT / "map_export"
AUTHOR_SCRIPT = '<script src="../guides/author.js"></script>'
IMAGE_CACHE = PROJECT / "output" / "site-image-cache"
DEFAULT_IMAGE_MODE = "lossless"


def image_mode(mode):
    if mode == "png":
        return mode
    try:
        from PIL import Image
        Image.init()
        formats = Image.SAVE
    except ImportError:
        formats = {}
    if mode == "auto":
        return "lossless" if "WEBP" in formats else "png"
    if "WEBP" not in formats or (mode == "compact" and "AVIF" not in formats):
        raise ValueError(f"{mode} 模式缺少图片编码器，请运行 python -m pip install -U Pillow")
    return mode


def encode_image(path, fmt):
    """Cache by input bytes and encoder settings so guide edits don't re-encode the map."""
    from PIL import Image

    data = path.read_bytes()
    # PNG's IHDR stores bit depth at byte 24. Keep higher precision originals.
    if not data.startswith(b"\x89PNG\r\n\x1a\n") or len(data) < 25 or data[24] > 8:
        return data
    options = (dict(lossless=True, quality=100, method=6, exact=True) if fmt == "webp"
               else dict(quality=90, subsampling="4:4:4", speed=7, max_threads=1))
    digest = hashlib.sha256(repr((Image.__version__, fmt, options)).encode())
    digest.update(data)
    key = digest.hexdigest()
    target = IMAGE_CACHE / (key + "." + fmt)
    if target.is_file():
        return target.read_bytes()
    buf = io.BytesIO()
    with Image.open(io.BytesIO(data)) as image:
        if getattr(image, "is_animated", False) or image.info.get("icc_profile"):
            return data
        image.save(buf, format=fmt, **options)
    IMAGE_CACHE.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=IMAGE_CACHE) as folder:
        tmp = Path(folder) / target.name
        tmp.write_bytes(buf.getvalue())
        os.replace(tmp, target)
    return buf.getvalue()


def release_files(mode=DEFAULT_IMAGE_MODE):
    mode = image_mode(mode)
    published = (ROOT / "guides/published.js").read_bytes()
    yield "guides/published.js", published
    yield ".nojekyll", b""
    for name in ("LICENSE", "GAME_ASSETS.md"):
        yield name, (PROJECT / name).read_bytes()
    names = [
        "index.html", "guides/guide.css", "guides/guide.js", "guides/locale.js",
        "interactive/layout.js", "interactive/markers.js", "interactive/paths.js",
        "interactive/endings.js", "interactive/areas.js", "interactive/orb-dial.webp",
        "book_pages/catalog.js", "book_pages/illustrations/single-page.png",
    ]
    for pattern in ("interactive/icons/*.png", "interactive/tiles/**/*.png", "book_pages/*.png"):
        matches = sorted(ROOT.glob(pattern))
        if not matches:
            raise ValueError(f"缺少发行资源 {pattern}")
        names.extend(path.relative_to(ROOT).as_posix() for path in matches)
    images = set(re.findall(r"!\[[^\]\n]*\]\((images/[0-9a-f]{64}\.png)\)", published.decode()))
    names.extend("guides/" + image for image in sorted(images))

    def prepare(name):
        path = ROOT / name
        if mode != "png" and name.startswith(("interactive/tiles/", "guides/images/")):
            preview = name.startswith("interactive/tiles/") and (path.name == "z0.png" or path.parent.name == "z1")
            fmt = "avif" if mode == "compact" and preview else "webp"
            encoded = encode_image(path, fmt)
            if len(encoded) < path.stat().st_size:
                return path.relative_to(ROOT).with_suffix("." + fmt).as_posix(), encoded
        return name, path.read_bytes()

    # Keep source references intact. Only the exported pages load this filename map.
    assets = {}
    workers = min(6, os.cpu_count() or 1)
    with ThreadPoolExecutor(max_workers=workers) as pool:
        for original, (name, data) in zip(names, pool.map(prepare, names)):
            if name != original:
                assets[original.split("/", 1)[1]] = name.split("/", 1)[1]
            yield name, data
    script = ""
    if assets:
        script = '<script src="../guides/assets.js"></script>'
        yield "guides/assets.js", ("window.MONOMOON_IMAGES = " + json.dumps(assets) + ";\n").encode()
    for name in ("interactive/index.html", "book_pages/index.html"):
        html = (ROOT / name).read_text(encoding="utf8")
        if html.count(AUTHOR_SCRIPT) != 1:
            raise ValueError(f"{name} 的作者脚本入口与发行配置不一致")
        yield name, html.replace(AUTHOR_SCRIPT, script).encode()


def write_zip(stream, mode=DEFAULT_IMAGE_MODE):
    with ZipFile(stream, "w", compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for name, data in release_files(mode):
            archive.writestr(name, data)


def write_directory(mode=DEFAULT_IMAGE_MODE):
    output = PROJECT / "dist"
    with tempfile.TemporaryDirectory(dir=PROJECT) as temporary:
        staging = Path(temporary) / "site"
        for name, data in release_files(mode):
            target = staging / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
        if output.exists():
            if (output.is_symlink() or output.resolve() != output or
                    not (output / ".nojekyll").is_file() or
                    not (output / "index.html").is_file()):
                raise ValueError("dist 已存在且无法识别为发行目录，请先将其改名。")
            previous = Path(temporary) / "previous"
            output.rename(previous)
            try:
                staging.rename(output)
            except OSError:
                previous.rename(output)
                raise
        else:
            staging.rename(output)
    return output


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--zip", action="store_true", help="生成 monomoon-site.zip，默认生成 dist 目录")
    parser.add_argument("--images", choices=("lossless", "compact", "png", "auto"), default=DEFAULT_IMAGE_MODE,
                        help="默认 lossless 无损优化，只有 auto 模式会在缺少 WebP 编码器时自动改用 PNG")
    args = parser.parse_args()
    try:
        mode = image_mode(args.images)
        print(f"图片模式 {mode}", flush=True)
        if args.zip:
            result = PROJECT / "monomoon-site.zip"
            with tempfile.TemporaryDirectory(dir=PROJECT) as temporary:
                archive_path = Path(temporary) / result.name
                write_zip(archive_path, mode)
                os.replace(archive_path, result)
        else:
            result = write_directory(mode)
    except (OSError, ValueError) as error:
        parser.exit(1, f"导出失败：{error}\n")
    print(f"已导出 {result}")
