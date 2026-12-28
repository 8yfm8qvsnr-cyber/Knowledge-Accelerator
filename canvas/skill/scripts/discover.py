"""Read paper links and index public GitHub file names without executing project code."""
import argparse,json,re,urllib.request,urllib.parse
from pathlib import Path
from datetime import date

def api(path):
    with urllib.request.urlopen('https://api.github.com/repos/'+path,timeout=25) as r:
        return json.load(r)

def inspect(repo):
    if not re.fullmatch(r'[\w.-]+/[\w.-]+',repo) or any(x in ('.','..') for x in repo.split('/')):
        raise ValueError('Invalid repository')
    meta=api(repo)
    name=meta['full_name']
    sha=api(name+'/commits/'+urllib.parse.quote(meta['default_branch'],safe=''))['sha']
    tree=api(name+'/git/trees/'+sha+'?recursive=1')
    base='https://github.com/'+name+'/blob/'+sha+'/'
    files={f['path'] for f in tree['tree'] if f['type']=='blob'}
    rules={'dependencies':r'(^|/)(requirements.*txt|environment.*ya?ml|pyproject.toml|setup.py|Dockerfile|.*lock)$',
           'truth':r'\.dot$|ground.?truth|adjacency|labels?', 'data':r'\.(csv|tsv|parquet|npz|mat|zip|h5|tar.gz)$|download',
           'experiments':r'\.ipynb$|experiment|benchmark|eval|train|reproduc',
           'implementation':r'\.(py|r|jl|cpp|m|prototxt)$','docs':r'readme|license|citation'}
    groups={k:[base+urllib.parse.quote(p) for p in sorted(files) if re.search(pat,p,re.I)] for k,pat in rules.items()}
    return dict(repository=name,commit=sha,truncated=tree['truncated'],candidates=groups,
                paired_stems=sorted(p[:-4] for p in files if p.endswith('.csv') and p[:-4]+'.dot' in files))

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('paper',type=Path)
    parser.add_argument('--repo',action='append',default=[])
    parser.add_argument('-o',required=True,type=Path)
    a=parser.parse_args()
    if a.paper.suffix.lower()=='.pdf':
        import fitz
        with fitz.open(a.paper) as doc:
            content='\n'.join(page.get_text()+'\n'+'\n'.join(l.get('uri','') for l in page.get_links()) for page in doc)
    else:
        content=a.paper.read_text(encoding='utf-8')
    links=sorted({s.rstrip('.,;)') for s in re.findall(r'https?://[^\s<>"?#]+',content) if '@' not in s})
    discovered=sorted({m[1].removesuffix('.git') for l in links if (m:=re.match(r'https?://(?:www\.)?github\.com/([\w.-]+/[\w.-]+)',l,re.I))})
    result=dict(checked=str(date.today()),links=links,github=discovered,reports={})
    for repo in dict.fromkeys(a.repo or discovered[:5]):
        try:
            result['reports'][repo]=inspect(repo)
        except Exception as e:
            result['reports'][repo]={'error':str(e)}
    with a.o.open('x',encoding='utf-8') as out:
        json.dump(result,out,ensure_ascii=False,indent=2)
