"""Run from the repo root with a Timeless RSS export and the Creativity post JSON."""
import json
import re
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path


class Article(HTMLParser):
    def __init__(self):
        super().__init__()
        self.blocks = []
        self.tag = None

    def handle_starttag(self, tag, attrs):
        if tag in ('p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'):
            self.tag = tag
            self.parts = []
            self.skip = 'button' in dict(attrs).get('class', '')
        elif tag == 'br' and self.tag:
            self.parts.append(' ')

    def handle_data(self, data):
        if self.tag:
            self.parts.append(data)

    def handle_endtag(self, tag):
        if tag != self.tag:
            return
        self.tag = None
        text = ' '.join(''.join(self.parts).split())
        if not text or self.skip or text in ('Subscribe now', 'Share', 'Leave a comment'):
            return
        if 'Subscribe for free to receive new posts' in text:
            return
        self.blocks.append(('# ' if tag.startswith('h') else '') + text)


episodes = ['wealth-happiness-and-the-art-of-doing', 'what-exactly-is-an-aha-moment',
            'what-david-goggins-taught-me-about', 'refuse-to-cut-corners-building-a',
            'no-cherished-outcome', 'the-mamba-mentality', 'this-is-water-a-timeless-approach',
            'confidence-humility-and-the-ego-in', 'stay-in-the-game']
posts = {item.findtext('link').split('/')[-1]: item.findtext('{*}encoded')
         for item in ET.parse(sys.argv[1]).findall('.//item')}
last = json.loads(Path(sys.argv[2]).read_text())
posts[last['canonical_url'].split('/')[-1]] = last['body_html']
books = Path('src/components/shelf/booksData.ts').read_text()
for i, (key, href) in enumerate(re.findall(r'id: "([^"]+)".*?href: "([^"]+)"', books, re.S)):
    slug = episodes[i] if href.startswith('/') else href.split('/')[-1]
    article = Article()
    article.feed(posts[slug])
    if not article.blocks:
        raise ValueError(key)
    Path(f'public/shelf-text/{key}.txt').write_text('\n\n'.join(article.blocks) + '\n')
