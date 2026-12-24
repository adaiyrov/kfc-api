"""Cheap schedule check before installing the model environment."""
import os
import re
import urllib.request
from datetime import datetime, timezone

with urllib.request.urlopen('https://www.ufc.com/events', timeout=30) as response:
    html = response.read().decode()
starts = sorted(set(int(value) for value in re.findall(r'data-main-card-timestamp=["\x27](\d+)', html)))
if not starts:
    raise RuntimeError('Official UFC schedule unavailable')
now = datetime.now(timezone.utc)
active = any(-48*3600 <= start-now.timestamp() <= 36*3600 for start in starts)
daily = now.hour < 4
force = os.environ.get('FORCE_REFRESH') == 'true'
with open(os.environ['GITHUB_OUTPUT'], 'a') as output:
    output.write('run='+str(active or daily or force).lower()+'\n')
