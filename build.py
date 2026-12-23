"""Собирает автономный однофайловый бандл 25347_82.html и статику для GitHub Pages (--pages)."""

import argparse
from pathlib import Path
import re
import shutil

ROOT = Path(__file__).resolve().parent
INDEX_PATH = ROOT / "index.html"
OUTPUT_PATH = ROOT / "25347_82.html"
DIST_DIR = ROOT / "dist"


def render_bundle() -> str:
    html = INDEX_PATH.read_text(encoding="utf-8")

    css_chunks = []

    def replace_css(match: re.Match) -> str:
        rel_path = match.group(1)
        content = (ROOT / rel_path).read_text(encoding="utf-8").strip()
        css_chunks.append(f"/* === {rel_path} === */\n{content}")
        return ""

    html = re.sub(
        r'<link\s+rel="stylesheet"\s+href="([^"]+)"\s*>\s*\n?',
        replace_css,
        html,
    )
    if css_chunks:
        style_block = "<style>\n" + "\n\n".join(css_chunks) + "\n</style>\n"
        html = html.replace("</head>", style_block + "</head>", 1)

    def replace_js(match: re.Match) -> str:
        rel_path = match.group(1)
        content = (ROOT / rel_path).read_text(encoding="utf-8").strip()
        return f"<script>\n/* === {rel_path} === */\n{content}\n</script>"

    html = re.sub(
        r'<script\s+src="([^"]+)"></script>',
        replace_js,
        html,
    )
    return html


def build(pages: bool = False) -> None:
    html = render_bundle()
    data_size = len(html.encode("utf-8"))

    if pages:
        if DIST_DIR.exists():
            shutil.rmtree(DIST_DIR)
        DIST_DIR.mkdir(parents=True, exist_ok=True)
        (DIST_DIR / "index.html").write_text(html, encoding="utf-8")
        (DIST_DIR / ".nojekyll").write_text("", encoding="utf-8")
        print(f"Built dist/index.html ({data_size} bytes) + dist/.nojekyll")
    else:
        OUTPUT_PATH.write_text(html, encoding="utf-8")
        print(f"Built {OUTPUT_PATH.name} ({data_size} bytes)")


def main() -> None:
    parser = argparse.ArgumentParser(description="Сборка автономного бандла и статики для GitHub Pages")
    parser.add_argument("--pages", action="store_true", help="Собрать статику в папку dist/")
    args = parser.parse_args()
    build(pages=args.pages)


if __name__ == "__main__":
    main()
