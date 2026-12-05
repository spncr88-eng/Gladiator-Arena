"""Reapply the saved visual theme while preserving the edited rulebook content."""
from pathlib import Path
import re, base64

root=Path(__file__).resolve().parents[1]
master=root/'Gladiator-Arena-Editable.html'
html=master.read_text(encoding='utf-8')
body=re.search(r'<main class="book">(.*?)</main>',html,re.S).group(1)
art='url("data:image/png;base64,'+base64.b64encode((root/'assets/weapon-card-parchment-v3.png').read_bytes()).decode()+'")'
css=(root/'source/arena-theme.css').read_text(encoding='utf-8').replace('__PAGE_ART__',art)
html=re.sub(r'<style id="weapon-card-theme">.*?</style>','',html,flags=re.S)
html=html.replace('</head>','<style id="weapon-card-theme">'+css+'</style></head>',1)
assert body==re.search(r'<main class="book">(.*?)</main>',html,re.S).group(1)
master.write_text(html,encoding='utf-8')
print('Reapplied the weapon-card theme. Rulebook content was preserved. Run Refresh-Pictures.ps1 to refresh exports.')
