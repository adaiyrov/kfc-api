"""Cheap cloud queue and schedule check, before downloading any model files."""
import json
import os
import urllib.request
from datetime import datetime, timezone

request=urllib.request.Request(
    'https://kfc-telegram-bot.kfc-ufc-bot.workers.dev/api/refresh',
    headers={'Cache-Control':'no-cache'})
with urllib.request.urlopen(request,timeout=30) as response:
    status=json.load(response)
now=datetime.now(timezone.utc)
last=datetime.fromisoformat(status['updated_at'].replace('Z','+00:00')).timestamp() if status.get('updated_at') else 0
start=datetime.fromisoformat(status['event_start'].replace('Z','+00:00')).timestamp() if status.get('event_start') else None
active=start is not None and -48*3600 <= start-now.timestamp() <= 36*3600
due=(now.timestamp()-last>=24*3600 or
     active and (now.timestamp()-last>=4*3600 or last<start-36*3600))
run=(status['status']=='queued' or due or os.environ.get('FORCE_REFRESH')=='true')
if status['status']=='running':
    run=False
with open(os.environ['GITHUB_OUTPUT'],'a') as output:
    output.write('run='+str(run).lower()+'\n')
