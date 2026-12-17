// Resolve the latest published tag, even while a new desktop build is still a draft.
const releases = 'https://github.com/vlmbuyd/plop/releases';
export async function onRequestGet({request}: {request:Request}) {
  const arch = new URL(request.url).searchParams.get('arch') === 'x64' ? 'x64' : 'arm64';
  const latest = releases + '/latest';
  try {
    const reply = await fetch(latest,{redirect:'manual',headers:{'User-Agent':'plop-download'}});
    const tag = reply.headers.get('location')?.match(/\/tag\/v(\d+\.\d+\.\d+)$/)?.[1];
    if (tag) return new Response(null,{status:302,headers:{
      Location: releases+'/download/v'+tag+'/plop-'+tag+'-'+arch+'.dmg',
      'Cache-Control':'public, max-age=120'
    }});
  } catch { /* Allow choosing the package on GitHub during a network failure. */ }
  return Response.redirect(latest,302);
}
