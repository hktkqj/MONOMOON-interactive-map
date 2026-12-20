"""Export the read-only MONOMOON site with the Python standard library."""
import argparse
import os
import re
import sys
import tempfile
from pathlib import Path
from zipfile import ZipFile


PROJECT = Path(__file__).resolve().parents[1]
ROOT = PROJECT / "map_export"
AUTHOR_SCRIPT = '<script src="../guides/author.js"></script>'


def release_files():
    published = (ROOT / "guides/published.js").read_bytes()
    yield "guides/published.js", published
    yield ".nojekyll", b""
    for name in ("LICENSE", "GAME_ASSETS.md"):
        yield name, (PROJECT / name).read_bytes()
    for name in ("interactive/index.html", "book_pages/index.html"):
        html = (ROOT / name).read_text(encoding="utf8")
        if html.count(AUTHOR_SCRIPT) != 1:
            raise ValueError(f"{name} 的作者脚本入口与发行配置不一致")
        yield name, html.replace(AUTHOR_SCRIPT, "").encode()
    names = [
        "index.html", "guides/guide.css", "guides/guide.js", "guides/locale.js",
        "interactive/layout.js", "interactive/markers.js", "interactive/paths.js",
        "interactive/endings.js", "interactive/orb-dial.webp",
        "book_pages/catalog.js", "book_pages/illustrations/single-page.png",
    ]
    for pattern in ("interactive/icons/*.png", "interactive/tiles/**/*.png", "book_pages/*.png"):
        matches = sorted(ROOT.glob(pattern))
        if not matches:
            raise ValueError(f"缺少发行资源 {pattern}")
        names.extend(path.relative_to(ROOT).as_posix() for path in matches)
    images = set(re.findall(r"!\[[^\]\n]*\]\((images/[0-9a-f]{64}\.png)\)", published.decode()))
    names.extend("guides/" + image for image in sorted(images))
    for name in names:
        yield name, (ROOT / name).read_bytes()


def write_zip(stream):
    with ZipFile(stream, "w") as archive:
        for name, data in release_files():
            archive.writestr(name, data)


def write_directory():
    output = PROJECT / "dist"
    with tempfile.TemporaryDirectory(dir=PROJECT) as temporary:
        staging = Path(temporary) / "site"
        for name, data in release_files():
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
    args = parser.parse_args()
    try:
        if args.zip:
            result = PROJECT / "monomoon-site.zip"
            with tempfile.TemporaryDirectory(dir=PROJECT) as temporary:
                archive_path = Path(temporary) / result.name
                write_zip(archive_path)
                os.replace(archive_path, result)
        else:
            result = write_directory()
    except (OSError, ValueError) as error:
        parser.exit(1, f"导出失败：{error}\n")
    print(f"已导出 {result}")
