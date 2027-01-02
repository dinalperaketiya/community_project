"""Read only the nine public official pages. Store evidence locally, never credentials."""
from html.parser import HTMLParser
from urllib.request import urlopen, Request
from urllib.parse import urljoin, urlparse
from pathlib import Path
from datetime import datetime, timezone
import hashlib, json
SLUGS=['vision-and-mission','librarians-message','history','library-network','opening-hours','location','accprofile','adp','parapprofiles']
class Article(HTMLParser):
    def __init__(self):
        super().__init__(); self.depth=0; self.start=None; self.text=[]; self.images=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='div':
            self.depth+=1
            if a.get('role')=='article': self.start=self.depth
        if self.start is not None and tag=='img' and a.get('src'):
            self.images.append(urljoin('https://www.sab.ac.lk',a['src']))
    def handle_endtag(self,tag):
        if tag=='div':
            if self.start==self.depth: self.start=None
            self.depth-=1
    def handle_data(self,data):
        if self.start is not None and data.strip(): self.text.append(' '.join(data.split()))
root=Path('.local/sources');root.mkdir(parents=True,exist_ok=True)
records=[]
for slug in SLUGS:
    url='https://www.sab.ac.lk/lib/'+slug
    try:
        with urlopen(Request(url,headers={'User-Agent':'SUSL-local-content-migration/2'}),timeout=30) as response:
            if urlparse(response.url).hostname!='www.sab.ac.lk': raise ValueError('Unexpected redirect')
            raw=response.read(3_000_000)
        parser=Article();parser.feed(raw.decode('utf-8'))
        record={'url':url,'fetchedAt':datetime.now(timezone.utc).isoformat(),'checksum':hashlib.sha256(raw).hexdigest(),'text':'\n'.join(parser.text),'images':list(dict.fromkeys(parser.images))}
        (root/(slug+'.json')).write_text(json.dumps(record,indent=2))
        records.append({k:v for k,v in record.items() if k!='text'})
        print(slug, 'readable characters:',len(record['text']))
    except Exception as error:
        records.append({'url':url,'error':str(error)})
        print(slug, 'REVIEW:',str(error))
(root/'manifest.json').write_text(json.dumps(records,indent=2))
