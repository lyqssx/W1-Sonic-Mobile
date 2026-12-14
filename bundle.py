"""Rebuild the inline iPhone audio bundle after changing a preview."""
import base64
import json
from pathlib import Path

root = Path(__file__).parent
page = root / 'index.html'
text = page.read_text()
tag = '<script id="audio-bundle" type="application/json">'
start = text.index(tag) + len(tag)
end = text.index('</script>', start)
data = [base64.b64encode((root/'music'/f'{name}.mp3').read_bytes()).decode()
        for name in ('First-Light', 'Daydream', 'Moonbeam')]
page.write_text(text[:start] + json.dumps(data) + text[end:])
