# Run locally: python -m pip install cryptography; python update_access.py
from pathlib import Path
from getpass import getpass
import os, json, re, base64, hashlib
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
p=Path(__file__).parent/'docs'/'index.html'
s=p.read_text(encoding='utf-8')
m=re.search(r'const ACCESS = (\{[^\n]+\});',s)
c=json.loads(m.group(1))
read=getpass('New ThingSpeak Read API Key: ').strip()
password=getpass('New strong password (at least 16 characters): ')
if len(password)<16 or not read or password!=getpass('Repeat password: '): raise SystemExit('Invalid input')
salt=os.urandom(16); iv=os.urandom(12)
k=hashlib.pbkdf2_hmac('sha256',password.encode(),salt,600000,32)
b=lambda x:base64.b64encode(x).decode()
c.update(salt=b(salt),iv=b(iv),cipher=b(AESGCM(k).encrypt(iv,read.encode(),None)),iterations=600000)
p.write_text(s[:m.start(1)]+json.dumps(c,separators=(',',':'))+s[m.end(1):],encoding='utf-8')
print('Updated docs/index.html. Upload only that file to GitHub.')
