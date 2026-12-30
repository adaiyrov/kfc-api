// Check the shared queue without downloading or installing model dependencies.
import {appendFile} from 'node:fs/promises';
const response=await fetch('https://kfc-telegram-bot.kfc-ufc-bot.workers.dev/api/refresh',{
  headers:{'Cache-Control':'no-cache'},
});
if(!response.ok) throw Error('Queue check returned HTTP '+response.status);
const status=await response.json();
if(typeof status.due!=='boolean') throw Error('Cloudflare scheduling decision missing');
const run=status.status!=='running' && (status.due || process.env.FORCE_REFRESH==='true');
await appendFile(process.env.GITHUB_OUTPUT,'run='+String(run)+'\n');
console.log('Shared refresh status:',status.status,'; update due:',run);
