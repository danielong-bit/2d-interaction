"""Create an offline zip and a separate editable project after npm run build."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from hashlib import sha256

root=Path(__file__).resolve().parents[1]
out=root/'release'
out.mkdir(exist_ok=True)
play=root/'dist'/'ghost-bridge'
assert (play/'index.html').exists(), 'Run npm run build first'
for src in (root/'public'/'ghost-bridge').rglob('*'):
    if src.is_file():
        assert src.read_bytes()==(play/src.relative_to(root/'public'/'ghost-bridge')).read_bytes(), src

def package(name,entries):
    path=out/name
    with ZipFile(path,'w',compression=ZIP_DEFLATED,compresslevel=6) as z:
        for entry,base in entries:
            for file in sorted(entry.rglob('*')) if entry.is_dir() else [entry]:
                if file.is_file() and file.name!='.DS_Store' and '__pycache__' not in file.parts:
                    z.write(file,file.relative_to(base).as_posix())
    with ZipFile(path) as z:
        assert z.testzip() is None
        assert 'index.html' in z.namelist()
        assert len(z.namelist())==len(set(z.namelist()))
        print(name,len(z.namelist()),path.stat().st_size,sha256(path.read_bytes()).hexdigest())

package('Lingfo-Arrival-Play.zip',[(play,play),(root/'开始前请读.txt',root)])
items=['.gitignore','README.md','开始前请读.txt','验收记录.md','index.html','metadata.json','package.json','package-lock.json','tsconfig.json','vite.config.ts','public','source-art','src','docs','tools','tests']
package('Lingfo-Arrival-Source.zip',[(root/f,root) for f in items])