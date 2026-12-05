from pathlib import Path
from zipfile import ZipFile
from hashlib import sha256
import json
from pypdf import PdfReader

root = Path(__file__).resolve().parents[1]
digest = lambda p: sha256(p.read_bytes()).hexdigest()
check = json.loads((root/'source/export-validation.json').read_text())
assert check['pageCount'] == 16
assert check['sha256'] == digest(root/'Gladiator-Arena-Editable.html')
assert not any(check[k] for k in ['brokenImages', 'missingAnchors', 'scriptErrors'])
assert min(p['clearance'] for p in check['pages']) >= 9
pdf = PdfReader(root/'Gladiator-Arena-Rulebook.pdf')
assert len(pdf.pages) == 16
assert 'Technique is planned' in pdf.pages[12].extract_text()
with ZipFile(root/'Gladiator-Arena-Picture-Pages.zip') as z:
    assert len(z.namelist()) == 16
    for p in sorted((root/'pictures').glob('page-*.png')):
        assert z.read('pictures/'+p.name) == p.read_bytes()
old = root/'source/verification.json'
archive = root/'editions/v0.1-before-rules-update-2026-12-05/verification.json'
if not archive.exists(): archive.write_bytes(old.read_bytes())
report = {
    'rules_edition': '0.2', 'theme_revision': 5, 'date': '2026-12-05',
    'master_sha256': check['sha256'],
    'visual_review': 'All 16 final PDF pages reviewed via rendered contact sheets; changed Mastery and equipment pages also reviewed individually. No clipping or overlap.',
    'rules_unchanged': False, 'interior_card_artwork_unchanged': False,
    'pdf_pages':16, 'picture_pages':16, 'picture_zip_matches_pngs':True,
    'minimum_footer_clearance':min(p['clearance'] for p in check['pages']),
    'exports':{f:digest(root/f) for f in ['Gladiator-Arena-Editable.html','Gladiator-Arena-Rulebook.pdf','Gladiator-Arena-Picture-Pages.zip']},
    'picture_sha256':{p.name:digest(p) for p in sorted((root/'pictures').glob('page-*.png'))}
}
old.write_text(json.dumps(report,indent=2)+'\n')
print('Verified: 16 PDF pages, current master hash, embedded Technique text, footer clearance, all picture ZIP entries.')
