"""Collect provenance for the official public Milestone 4 sources."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen
import json

ROOT = "https://www.sab.ac.lk/lib/"
SOURCES = (
    "library-membership", "rules-regulations", "fines-and-lost-items",
    "useful-forms", "other-services", "node/1", "consultations",
    "libraining", "orientation", "hlp", "comout", "lqac", "activities", "contact-us",
)
DOCUMENT_SUFFIXES = (".pdf", ".doc", ".docx")


class Evidence(HTMLParser):
    def __init__(self, url):
        super().__init__()
        self.url = url
        self.inside_title = False
        self.title = []
        self.documents = set()

    def handle_starttag(self, tag, attrs):
        if tag == "title":
            self.inside_title = True
        if tag == "a":
            href = urljoin(self.url, dict(attrs).get("href", ""))
            target = urlsplit(href)
            if (
                target.scheme == "https"
                and target.hostname == "www.sab.ac.lk"
                and not target.query
                and not target.fragment
                and target.path.lower().endswith(DOCUMENT_SUFFIXES)
            ):
                self.documents.add(href)

    def handle_endtag(self, tag):
        if tag == "title":
            self.inside_title = False

    def handle_data(self, data):
        if self.inside_title:
            self.title.append(data.strip())


def collect(route):
    url = ROOT + route
    try:
        with urlopen(Request(url, headers={"User-Agent": "SUSL-Library-Content-Review/4"}), timeout=25) as response:
            final = urlsplit(response.url)
            if final.scheme != "https" or final.hostname != "www.sab.ac.lk":
                raise ValueError("Unexpected destination")
            if response.headers.get_content_type() != "text/html":
                raise ValueError("Expected a public HTML page")
            raw = response.read(3_000_001)
            if len(raw) > 3_000_000:
                raise ValueError("Source exceeds the collection size limit")
            encoding = response.headers.get_content_charset() or "utf-8"
        parser = Evidence(url)
        parser.feed(raw.decode(encoding, errors="replace"))
        return {
            "url": url,
            "fetchedAt": datetime.now(timezone.utc).isoformat(),
            "checksum": sha256(raw).hexdigest(),
            "title": " ".join(parser.title),
            "documents": sorted(parser.documents),
        }
    except (OSError, ValueError) as error:
        return {"url": url, "error": str(error)}


def main():
    root = Path(".local/site-sources")
    root.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=4) as workers:
        records = list(workers.map(collect, SOURCES))
    (root / "manifest.json").write_text(json.dumps(records, indent=2) + "\n")
    for record in records:
        print(record["url"], record.get("error", record.get("title", "")))


if __name__ == "__main__":
    main()
