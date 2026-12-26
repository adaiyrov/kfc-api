const origin='https://kfc-telegram-bot.kfc-ufc-bot.workers.dev';
const oidc=await fetch(process.env.ACTIONS_ID_TOKEN_REQUEST_URL+'&audience=fight-system-platform',{
  headers:{Authorization:'Bearer '+process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN},
});
if(!oidc.ok) throw Error('GitHub identity unavailable');
const {value}=await oidc.json();
const response=await fetch(origin+'/api/pipeline-control',{
  method:'POST',headers:{Authorization:'Bearer '+value,'Content-Type':'application/json'},
  body:JSON.stringify({action:process.argv[2],run_id:process.env.GITHUB_RUN_ID}),
});
if(!response.ok) throw Error('Cloudflare pipeline status unavailable');
const status=await response.json();
if(process.argv[2]==='claim' && !status.claimed) throw Error('Another update is running');
