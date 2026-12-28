"""Extract page-indexed evidence and render whole pages, including vector figures."""
from pathlib import Path
import argparse, re, json, hashlib
import pymupdf as pdf
p=argparse.ArgumentParser()
p.add_argument('file',type=Path)
p.add_argument('folder',type=Path)
p.add_argument('--pages',help='comma-separated physical PDF page numbers, starting at 1')
p.add_argument('--scale',type=float,default=1.65)
a=p.parse_args()
a.folder.mkdir(parents=True,exist_ok=True)
digest=hashlib.sha256(a.file.read_bytes()).hexdigest()
marker=a.folder/'source.sha256'
if marker.exists() and marker.read_text().strip()!=digest: p.error('Use a new folder for a different PDF')
marker.write_text(digest)
with pdf.open(a.file) as doc:
 if doc.needs_pass:p.error('Locked PDF')
 if a.pages:
  ids=[int(i)-1 for i in a.pages.split(',')]
  for i in ids:
   if not 0<=i<len(doc):p.error('Page outside PDF')
   doc[i].get_pixmap(matrix=pdf.Matrix(a.scale,a.scale),alpha=False).save(str(a.folder/f'p{i+1}.png'))
 else:
  index=[]
  with (a.folder/'pages.txt').open('w',encoding='utf-8') as f:
   for page in doc:
    txt=page.get_text()
    f.write(f'\n\n===== PDF {page.number+1} =====\n{txt}')
    hints=[line[:160] for line in txt.splitlines() if re.search(r'(?i)^\s*(?:fig(?:ure)?\.?\s*\d|algorithm\s*\d|图\s*\d|算法\s*\d)|(?:methods?|architecture|proposed approach|方法|框架)\s*$',line)]
    index.append(dict(page=page.number+1,visual_check=len(txt.strip())<120,hints=hints[:12]))
  (a.folder/'index.json').write_text(json.dumps(index,ensure_ascii=False,indent=1),encoding='utf-8')
  print(len(index),'pages. Possible Methods / figures:',[r['page'] for r in index if r['hints'] or r['visual_check']])
