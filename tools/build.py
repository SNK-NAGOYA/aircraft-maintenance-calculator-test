"""Generate a fresh Pages directory. Only approved test icons belong in icons/test/."""
import argparse
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('target', choices=['test', 'production'])
parser.add_argument('output', type=Path)
args = parser.parse_args()
test = args.target == 'test'
out = args.output
icons = ROOT / 'icons'
source = icons / 'test' if test else icons
names = ['favicon.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png']
if not all((source / name).is_file() for name in names):
    parser.error('Missing approved icons.')

html = (ROOT / 'index.html').read_text(encoding='utf-8')
manifest = json.loads((ROOT / 'manifest.json').read_text(encoding='utf-8'))


def replace_once(before, after):
    global html
    if html.count(before) != 1:
        raise ValueError(f'Unexpected template for {before}')
    html = html.replace(before, after)


replace_once('name="amc-target" content="local"', f'name="amc-target" content="{args.target}"')
if test:
    manifest['name'] += ' TEST'
    manifest['short_name'] = 'AMC TEST'
    replace_once('<title>', '<title>[TEST] ')
    replace_once('name="apple-mobile-web-app-title" content="AMC"',
                 'name="apple-mobile-web-app-title" content="AMC TEST"')
else:
    replace_once('<meta name="robots" content="noindex">\n', '')

# Keep the same relative asset URLs and SW cache list in both builds.
out.mkdir(parents=True, exist_ok=False)
(out / 'icons').mkdir()
for name in names:
    shutil.copyfile(source / name, out / 'icons' / name)
for name in ['header-calculator.png', 'header-helicopter.png']:
    shutil.copyfile(icons / name, out / 'icons' / name)
for name in ['pwa.js', 'analytics.js', 'sw.js', 'version.json']:
    shutil.copyfile(ROOT / name, out / name)
(out / 'index.html').write_text(html, encoding='utf-8')
(out / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
