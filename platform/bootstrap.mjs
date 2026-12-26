// Only this bootstrap, the schedule gate and encrypted runtime are public.
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {createDecipheriv} from 'node:crypto';
import {execFileSync} from 'node:child_process';

const audience='fight-system-platform';
const oidc=await fetch(process.env.ACTIONS_ID_TOKEN_REQUEST_URL+'&audience='+audience,{
  headers:{Authorization:'Bearer '+process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN},
});
if (!oidc.ok) throw Error('GitHub identity unavailable');
const {value}=await oidc.json();
const response=await fetch('https://kfc-telegram-bot.kfc-ufc-bot.workers.dev/api/pipeline-session',{
  method:'POST',headers:{Authorization:'Bearer '+value},
});
if (!response.ok) throw Error('Cloudflare rejected this workflow identity');
const credentials=await response.json();
for(const secret of Object.values(credentials)) console.log('::add-mask::'+secret);
const manifest=JSON.parse(await readFile('platform/runtime.json','utf8'));
const encrypted=Buffer.concat(await Promise.all(manifest.parts.map(file=>readFile('platform/'+file))));
const decipher=createDecipheriv('aes-256-gcm',Buffer.from(credentials.runtime_key,'base64url'),encrypted.subarray(0,12));
decipher.setAuthTag(encrypted.subarray(-16));
await writeFile('runtime.tar.gz',Buffer.concat([decipher.update(encrypted.subarray(12,-16)),decipher.final()]));
execFileSync('tar',['-xzf','runtime.tar.gz'],{stdio:'inherit'});
await writeFile('/tmp/base-raw.json',JSON.stringify(await readdir('data/live/raw')));
try {
  const patch=await readFile('platform/patch.bin');
  const decoder=createDecipheriv('aes-256-gcm',Buffer.from(credentials.runtime_key,'base64url'),patch.subarray(0,12));
  decoder.setAuthTag(patch.subarray(-16));
  await writeFile('patch.tar.gz',Buffer.concat([decoder.update(patch.subarray(12,-16)),decoder.final()]));
  execFileSync('tar',['-xzf','patch.tar.gz'],{stdio:'inherit'});
} catch(error) {
  if(error.code!=='ENOENT') throw error;
}

await writeFile(process.env.GITHUB_ENV,'PUBLISH_TOKEN='+credentials.publish_token+'\nRUNTIME_KEY='+credentials.runtime_key+'\n',{flag:'a'});
