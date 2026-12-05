from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from PIL import Image, ImageOps, ImageDraw, ImageFont
from pypdf import PdfReader
import json, shutil

root=Path(__file__).resolve().parents[1]
pdf=root/'Gladiator-Arena-Rulebook.pdf'
reader=PdfReader(pdf)
count=len(reader.pages)
images=sorted((root/'pictures').glob('page-*.png'))
expected=[root/'pictures'/f'page-{i:0{len(str(count))}d}.png' for i in range(1,count+1)]
assert all(p.exists() for p in expected), 'A rendered page is missing.'
images=expected
assert len(reader.pages)==json.loads((root/'source/export-validation.json').read_text())['pageCount'], 'PDF page count mismatch.'
for i,p in enumerate(images):
    with Image.open(p) as im:
        assert im.size==(1700,2200),(p,im.size)

with ZipFile(root/'Gladiator-Arena-Picture-Pages.zip','w',ZIP_DEFLATED) as z:
    for p in images:z.write(p,'pictures/'+p.name)

css='''*{box-sizing:border-box}body{margin:0;background:#211f1b;color:#ede6d0;font:17px Georgia,serif}main{max-width:1120px;margin:45px auto;padding:0 24px}h1{font-weight:normal;font-size:44px;margin-bottom:12px}p{line-height:1.6}a{color:#ebca8a}.kicker{font:12px Arial;letter-spacing:3px;color:#c79b5d}.links{display:flex;flex-wrap:wrap;gap:12px;margin:25px 0}.links a{display:inline-block;padding:15px 21px;border:1px solid #a98043;color:#fff0cf;text-decoration:none;background:#51452d;border-radius:4px}.links a.secondary{background:#333127}.hero{display:grid;grid-template-columns:1fr 300px;gap:40px;align-items:start}.hero img{width:100%;box-shadow:0 8px 28px #0007}.note{font-size:14px;color:#ceb68d}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:24px;margin-top:30px}.grid img{width:100%;display:block}.grid a{font:12px Arial;text-decoration:none}.grid span{display:block;margin:9px 0 18px}ol{padding-left:25px}li{padding-left:4px;margin-bottom:13px;line-height:1.5}code{font-size:13px}h2{font-weight:normal;color:#ebc88d;margin-top:30px}footer{border-top:1px solid #775837;margin-top:40px;padding:20px 0;font:12px Arial;color:#bda37a}@media(max-width:740px){.hero{grid-template-columns:1fr}.hero img{max-width:300px}}'''
gallery='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Gladiator Arena · Picture Rulebook</title><style>'+css+'</style><main><p class="kicker">GLADIATOR ARENA</p><h1>Picture rulebook</h1><p>Development edition 0.2. Select a page to open the full-size 200 dpi picture.</p><div class="links"><a href="START-HERE.html">Rulebook home</a><a href="Gladiator-Arena-Rulebook.pdf">Open PDF</a><a href="Gladiator-Arena-Picture-Pages.zip">Download all pictures</a></div><div class="grid">'+''.join(f'<a href="pictures/{p.name}"><img src="pictures/{p.name}" alt="Rulebook page {i}" loading="lazy"><span>PAGE {i:02d}</span></a>' for i,p in enumerate(images,1))+'</div></main></html>'
(root/'Picture-Rulebook.html').write_text(gallery,encoding='utf-8')
home='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Gladiator Arena · Rulebook Home</title><style>'''+css+'''</style><main><p class="kicker">YOUR PERMANENT RULEBOOK FOLDER</p><div class="hero"><div><h1>Gladiator Arena<br>Rulebook</h1><p>The editable document and picture edition live together here. The design uses your existing arena and card artwork, parchment pages, burgundy, and bronze.</p><div class="links"><a href="Gladiator-Arena-Editable.html">Open editable rulebook</a><a class="secondary" href="Gladiator-Arena-Rulebook.pdf">Read / print PDF</a><a class="secondary" href="Picture-Rulebook.html">View picture pages</a><a class="secondary" href="Gladiator-Arena-Picture-Pages.zip">All pictures as ZIP</a></div><p class="note">16 pages · Development edition 0.2 · December 5, 2026<br>Unfinished and conflicting rules are marked In Development.</p></div><a href="Gladiator-Arena-Rulebook.pdf"><img src="pictures/page-01.png" alt="Gladiator Arena rulebook cover"></a></div><h2>Type in it and save</h2><ol><li>Open the editable rulebook in Chrome or Edge and select <b>Edit rulebook</b>.</li><li>Click any text on a page and make your change. Select <b>Save changes</b>.</li><li>Save into this Rulebook folder as <b>Gladiator-Arena-Editable.html</b>, replacing the previous editable file. If your browser downloads a copy, move that copy here using the same name. Do not close with unsaved changes.</li></ol><h2>Refresh the picture edition</h2><p>After saving the editable file, run <b>Refresh-Pictures.ps1</b> in this folder, or ask Codex to refresh the picture version. It updates the PDF, all 16 PNG pages, this gallery, and the ZIP from your saved text. It does not rewrite the editable master.</p><p class="note">A red page outline in the editor means new text is too long for that page. Shorten the text or ask Codex to adjust the layout before exporting. The original edition is preserved under <b>editions/v0.1-2026-12-04</b>. Local files in OneDrive are saved here; cloud sync depends on your OneDrive settings.</p><footer>Bookmark this page. All current versions stay together in this folder.</footer></main></html>'''
home=home.replace('The design uses your existing arena and card artwork, parchment pages, burgundy, and bronze.','Neutral bone parchment, blood-red panels, aged bronze frames, and Roman laurels carry the weapon-card style throughout. The cover features a new Varro illustration matched to the gladiator artwork.')
home=home.replace('16 pages · Development edition 0.2 · December 5, 2026','16 pages · Development edition 0.2 · December 5, 2026 · Blood-red theme revision 5')
(root/'START-HERE.html').write_text(home.replace('16 pages',f'{count} pages').replace('all 16 PNG pages',f'all {count} PNG pages'),encoding='utf-8')

# Review contact sheets, not delivery art. Full-size public PNGs remain untouched.
tmp=root.parent/'tmp/rulebook'
tmp.mkdir(parents=True,exist_ok=True)
font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',20)
for start in range(0,count,4):
    canvas=Image.new('RGB',(840,1140),'#d1c6b6')
    for k,p in enumerate(images[start:start+4]):
        im=Image.open(p).convert('RGB');im.thumbnail((396,514))
        x=18+(k%2)*414;y=15+(k//2)*565
        canvas.paste(im,(x,y));ImageDraw.Draw(canvas).text((x,y+522),f'Page {start+k+1}',font=font,fill='#31251b')
    canvas.save(tmp/f'contact-{start+1:02d}.jpg',quality=90)
print(json.dumps({'pdf_pages':count,'picture_pages':len(images),'dimensions':'1700 x 2200','zip':str(root/'Gladiator-Arena-Picture-Pages.zip')}))
