// Check the shared queue without downloading or installing model dependencies.
import {appendFile} from 'node:fs/promises';
const response=await fetch('https://kfc-telegram-bot.kfc-ufc-bot.workers.dev/api/refresh',{
  headers:{'Cache-Control':'no-cache'},
});
if(!response.ok) throw Error('Queue check returned HTTP '+response.status);
const status=await response.json();
const now=Date.now()/1000;
const last=status.updated_at ? Date.parse(status.updated_at)/1000 : 0;
const start=status.event_start ? Date.parse(status.event_start)/1000 : null;
const recent=status.recent_event_start ? Date.parse(status.recent_event_start)/1000 : null;
const before=start!==null && start>now && start-now<=36*3600;
const after=recent!==null && now-recent>=0 && now-recent<=48*3600;
const active=before || after;
const due=now-last>=24*3600 || active && (now-last>=4*3600 || (before && last<start-36*3600));
const retry=status.status==='error' && now-(status.finished_at || status.started_at || 0)/1000>=1800;
const run=status.status!=='running' && (status.status==='queued' || retry || due || process.env.FORCE_REFRESH==='true');
await appendFile(process.env.GITHUB_OUTPUT,'run='+String(run)+'\n');
console.log('Shared refresh status:',status.status,'; update due:',run);
