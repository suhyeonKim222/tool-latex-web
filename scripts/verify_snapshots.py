"""Verify golden snapshots, secrets safety, and the local static site."""

from functools import partial
from html.parser import HTMLParser
from http.server import HTTPServer, SimpleHTTPRequestHandler
import os
from pathlib import Path
import re
import subprocess
import sys
from threading import Thread
from urllib.parse import quote, unquote, urlsplit
from urllib.request import HTTPRedirectHandler, ProxyHandler, build_opener


ROOT = Path(__file__).resolve().parents[1]
SKIP_DIRECTORIES = {
    ".git", ".venv", "venv", "node_modules", "__pycache__", ".pytest_cache",
}
SECRET_PATTERNS = (
    ("private key", re.compile(r"-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----")),
    ("AWS access key", re.compile(r"\b(?:AKIA|ASIA)[A-Z0-9]{16}\b")),
    ("GitHub token", re.compile(r"\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{30,})\b")),
    ("Google API key", re.compile(r"\bAIza[A-Za-z0-9_-]{35}\b")),
    ("Slack token", re.compile(r"\bxox[baprs]-[A-Za-z0-9-]{10,}\b")),
    ("live API key", re.compile(r"\b(?:sk_live_[A-Za-z0-9]{16,}|sk-(?:proj-)?[A-Za-z0-9_-]{20,})\b")),
    (
        "credential assignment",
        re.compile(
            r"""(?i)\b(?:[\w.-]*[_-])?(?:api[_-]?key|(?:access[_-]?)?token|"""
            r"""password|passwd|(?:client[_-]?)?secret)["']?[ \t]*[:=][ \t]*"""
            r"""(?:["'][^"'\r\n]{4,}["']|[A-Za-z0-9_+./=-]{8,}(?=[ \t,;#}]|$))"""
        ),
    ),
    (
        "credentials in URL",
        re.compile(r"\b[a-zA-Z][a-zA-Z0-9+.-]*://[^/\s:@]+:[^/\s@]+@"),
    ),
)
REQUIRED_FILES = ("index.html", "assets/styles.css", "assets/favicon.svg", "src/app.js", "src/samples.js")
NETWORK_API = re.compile(r"\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|WebTransport|RTCPeerConnection)\b")
JS_SPACING = r"(?:\s|/\*[\s\S]*?\*/|//[^\r\n]*)*"
MODULE_REFERENCE = re.compile(
    rf"\b(?:from{JS_SPACING}|import{JS_SPACING}(?:\({JS_SPACING})?)"
    r"(?P<quote>['\"`])(?P<url>[^'\"`\r\n]+)(?P=quote)"
)
CSS_REFERENCE = re.compile(
    r"\burl\(\s*(?:\"([^\"]*)\"|'([^']*)'|([^\s)'\"]+))\s*\)|"
    r"@import\s*(?:\"([^\"]*)\"|'([^']*)')",
    re.IGNORECASE,
)
CSS_ESCAPE = re.compile(r"\\(?:([0-9a-f]{1,6})[ \t\r\n\f]?|(\r\n|[\r\n\f])|(.))", re.IGNORECASE)
RESOURCE_ATTRIBUTES = {"action", "background", "formaction", "manifest", "poster", "src", "xlink:href"}


def decode_css_escape(match):
    if match[1]:
        codepoint = int(match[1], 16)
        return chr(codepoint) if 0 < codepoint <= 0x10FFFF else "\ufffd"
    return match[3] or ""


def css_references(source):
    source = re.sub(r"/\*.*?\*/", " ", source, flags=re.DOTALL)
    source = CSS_ESCAPE.sub(decode_css_escape, source)
    for match in CSS_REFERENCE.finditer(source):
        yield next(value for value in match.groups() if value is not None)


class MarkupResources(HTMLParser):
    def __init__(self):
        super().__init__()
        self.references = []
        self.inline_type = None

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        rel = (attributes.get("rel") or "").lower().split()
        for name, value in attrs:
            value = value or ""
            if name == "href" and (tag in {"a", "area"} or (tag == "link" and rel == ["canonical"])):
                continue
            if name in RESOURCE_ATTRIBUTES or name == "href" or (tag == "object" and name == "data"):
                self.references.append(value)
            if name in {"srcset", "imagesrcset", "ping"}:
                candidates = value.split() if name == "ping" else value.split(",")
                for candidate in candidates:
                    fields = candidate.split()
                    if fields:
                        self.references.append(fields[0])
            if name == "style" or "url(" in value.lower():
                self.references.extend(css_references(value))
        if tag == "style" or (tag == "script" and attributes.get("type") != "application/ld+json"):
            self.inline_type = tag

    def handle_endtag(self, tag):
        if tag == self.inline_type:
            self.inline_type = None

    def handle_data(self, data):
        if self.inline_type == "style":
            self.references.extend(css_references(data))
        if self.inline_type == "script":
            self.references.extend(module_references(data))


def module_references(source):
    for match in MODULE_REFERENCE.finditer(source):
        reference = match["url"]
        if not reference.startswith(("./", "../")):
            raise ValueError(f"expected a relative module import, found {reference!r}")
        yield reference


def local_resource(path, reference):
    # Browsers normalize backslashes and embedded ASCII whitespace in resource URLs.
    reference = reference.strip().replace("\\", "/").translate(str.maketrans("", "", "\t\r\n"))
    url = urlsplit(reference)
    if url.scheme or url.netloc or reference.startswith("//"):
        raise ValueError(f"external resource {reference!r}")
    if not url.path and url.fragment and reference.startswith("#"):
        return path
    if not url.path:
        raise ValueError(f"empty resource path {reference!r}")
    target = (path.parent / unquote(url.path)).resolve()
    if not target.is_relative_to(ROOT) or not target.is_file():
        raise ValueError(f"resource {reference!r} must resolve to a local project file")
    return target


def verify_privacy():
    pending = {ROOT / name for name in REQUIRED_FILES}
    pending.update(path for directory in ("assets", "src") for path in (ROOT / directory).rglob("*") if path.is_file())
    checked = set()
    while pending:
        path = min(pending)
        pending.remove(path)
        if not path.resolve().is_relative_to(ROOT) or not path.is_file():
            raise ValueError(f"{path.relative_to(ROOT)}: expected a local project file")
        checked.add(path)
        if path.suffix.lower() not in {".html", ".svg", ".css", ".js", ".mjs", ".cjs"}:
            continue
        source = path.read_text(encoding="utf-8")
        try:
            api = NETWORK_API.search(source)
            if api:
                line = source.count("\n", 0, api.start()) + 1
                raise ValueError(f"line {line}: forbidden network API {api[0]}")
            if path.suffix.lower() in {".html", ".svg"}:
                parser = MarkupResources()
                parser.feed(source)
                parser.close()
                references = parser.references
            elif path.suffix.lower() == ".css":
                references = css_references(source)
            else:
                references = module_references(source)
            pending.update(local_resource(path, reference) for reference in references)
            pending.difference_update(checked)
        except ValueError as error:
            raise ValueError(f"{path.relative_to(ROOT)}: {error}") from error
    print(f"External resource and network API checks passed ({len(checked)} files).", flush=True)
    return checked


class SmokeRequestHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def verify_http(paths):
    routes = {"/": ROOT / "index.html"}
    routes.update(("/" + quote(path.relative_to(ROOT).as_posix()), path) for path in sorted(paths))
    handler = partial(SmokeRequestHandler, directory=str(ROOT))
    opener = build_opener(ProxyHandler({}), NoRedirect())
    try:
        server = HTTPServer(("127.0.0.1", 0), handler)
    except OSError as error:
        raise ValueError(f"HTTP smoke check could not bind to loopback: {error}") from error
    with server:
        worker = Thread(target=server.serve_forever, kwargs={"poll_interval": 0.05}, daemon=True)
        worker.start()
        try:
            for route, path in routes.items():
                try:
                    with opener.open(f"http://127.0.0.1:{server.server_port}{route}", timeout=5) as response:
                        if response.status != 200 or response.read() != path.read_bytes():
                            raise ValueError("expected HTTP 200 with the original file contents")
                except (OSError, ValueError) as error:
                    raise ValueError(f"HTTP smoke check {route}: {error}") from error
        finally:
            server.shutdown()
            worker.join()
    print(f"Local HTTP smoke check passed ({len(routes)} routes returned HTTP 200).", flush=True)


def raise_walk_error(error):
    raise error


def scan_secrets():
    findings = []
    for directory, subdirectories, filenames in os.walk(ROOT, onerror=raise_walk_error):
        subdirectories[:] = sorted(set(subdirectories) - SKIP_DIRECTORIES)
        for filename in sorted(filenames):
            path = Path(directory) / filename
            relative = path.relative_to(ROOT)
            if filename == ".env" or filename.startswith(".env."):
                findings.append(f"{relative}: environment file")
                continue
            if path.is_symlink() or not path.is_file():
                continue
            data = path.read_bytes()
            if b"\0" in data:
                continue
            lines = data.decode("utf-8", errors="replace").splitlines()
            for line_number, line in enumerate(lines, 1):
                for label, pattern in SECRET_PATTERNS:
                    if pattern.search(line):
                        findings.append(f"{relative}:{line_number}: possible {label}")
    return findings


def main():
    try:
        findings = scan_secrets()
        if findings:
            for finding in findings:
                print(finding, file=sys.stderr)
            return 1

        print("Secrets scan passed.", flush=True)
        paths = verify_privacy()
        result = subprocess.run(
            ["node", "--test", "tests/snapshots.test.mjs"], cwd=ROOT, check=False
        )
        if result.returncode:
            return result.returncode
        verify_http(paths)
        return 0
    except (OSError, ValueError) as error:
        print(f"Verification could not run: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
