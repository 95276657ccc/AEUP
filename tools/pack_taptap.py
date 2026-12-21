"""Run after tools/build.py to package the standalone game for TapTap H5."""
from argparse import ArgumentParser
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
html = (root / 'index.html').read_text(encoding='utf-8')

# Preserve the standalone build and disable local-only features even if a
# WebView loads the downloaded package via file://.
for old, new in [
    ("const localTrial=location.protocol==='file:'&&new URLSearchParams(location.search).get('trial')!=='off';",
     "const localTrial=false;"),
    ("$('review').hidden=location.protocol!=='file:';", "$('review').hidden=true;"),
]:
    if html.count(old) != 1:
        raise SystemExit(f'Check the TapTap build rule for {old!r} before packaging.')
    html = html.replace(old, new)

if '<title>暮岭漂移</title>' not in html or any(old in html for old in (
        '秋名山', 'AKINA PASS', '急速漂移', '极速漂移', '>急速</text>')):
    raise SystemExit('Rebuild the renamed game before packaging.')

parser = ArgumentParser(description=__doc__)
parser.add_argument('--output', type=Path, default=Path('dist/暮岭漂移-H5.zip'))
archive = root / parser.parse_args().output
archive.parent.mkdir(exist_ok=True)
with ZipFile(archive, 'w') as package:
    package.writestr(ZipInfo('drift/index.html'), html.encode('utf-8'),
                     compress_type=ZIP_DEFLATED, compresslevel=9)
print(archive)
