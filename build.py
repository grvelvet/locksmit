"""Собирает автономный однофайловый бандл 25347_82.html из index.html, css/* и js/*."""

from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
INDEX_PATH = ROOT / "index.html"
OUTPUT_PATH = ROOT / "25347_82.html"


def build() -> None:
    html = INDEX_PATH.read_text(encoding="utf-8")

    # Собираем все локальные CSS в один <style>-блок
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

    # Инлайним локальные JS в исходном порядке подключения
    def replace_js(match: re.Match) -> str:
        rel_path = match.group(1)
        content = (ROOT / rel_path).read_text(encoding="utf-8").strip()
        return f"<script>\n/* === {rel_path} === */\n{content}\n</script>"

    html = re.sub(
        r'<script\s+src="([^"]+)"></script>',
        replace_js,
        html,
    )

    OUTPUT_PATH.write_text(html, encoding="utf-8")
    print(f"Built {OUTPUT_PATH.name} ({len(html.encode('utf-8'))} bytes)")


if __name__ == "__main__":
    build()
