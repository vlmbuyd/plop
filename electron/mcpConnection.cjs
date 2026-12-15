const fs = require('node:fs/promises');
const path = require('node:path');
const quote = value => "'" + value.replaceAll("'", "'\\''") + "'";
/** A stable entry point survives a Daru/plop bundle or executable rename. No credentials. */
async function connectionInfo({dataDir,bundle,command,entry}) {
  if (!bundle) return {command,args:[entry],env:{ELECTRON_RUN_AS_NODE:'1',DARU_DATA_DIR:dataDir},packaged:false};
  const dir = path.join(dataDir,'mcp'), launcher = path.join(dir,'plop-mcp.sh');
  const candidates = [...new Set([bundle,path.join(path.dirname(bundle),'plop.app'),'/Applications/plop.app','/Applications/Daru.app'])];
  const script = ['#!/bin/sh','set -eu',`export ELECTRON_RUN_AS_NODE=1 DARU_DATA_DIR=${quote(dataDir)}`,
    `for app in ${candidates.map(quote).join(' ')}; do`,
    '  plist="$app/Contents/Info.plist"',
    '  [ "$(/usr/bin/plutil -extract CFBundleIdentifier raw -o - "$plist" 2>/dev/null || true)" = "local.daru.desktop" ] || continue',
    '  binary=$(/usr/bin/plutil -extract CFBundleExecutable raw -o - "$plist" 2>/dev/null || true)',
    '  case "$binary" in ""|*/*) continue;; esac',
    '  [ -x "$app/Contents/MacOS/$binary" ] || continue',
    '  exec "$app/Contents/MacOS/$binary" "$app/Contents/Resources/app.asar/electron/mcp.cjs" "$@"',
    'done','echo "plop 앱을 찾지 못했어요. 앱을 설치한 뒤 연결 설정을 다시 열어 주세요." >&2','exit 1',''].join('\n');
  await fs.mkdir(dir,{recursive:true});
  const tmp = launcher + '.' + require('node:crypto').randomUUID();
  await fs.writeFile(tmp,script,{mode:0o700,flag:'wx'});
  await fs.rename(tmp,launcher);
  return {command:'/bin/sh',args:[launcher],env:{},packaged:true};
}
const locations = {
  desktop: ['appData','Claude','claude_desktop_config.json'],
  cursor: ['home','.cursor','mcp.json'],
  gemini: ['home','.gemini','settings.json'],
  vscode: ['appData','Code','User','mcp.json'],
};
function configPath(app, client) {
  if (!Object.hasOwn(locations,client)) throw Error('지원하지 않는 앱이에요.');
  const [root,...parts] = locations[client];
  return path.join(app.getPath(root), ...parts);
}
const object = v => v && typeof v === 'object' && !Array.isArray(v);
async function read(file) {
  try { return await fs.readFile(file,'utf8'); }
  catch (e) { if (e.code !== 'ENOENT') throw e; }
}
function owns(server,info) {
  if (!Array.isArray(server?.args)) return false;
  if (server.command === info.command && server.args[0] === info.args[0]) return true;
  return /^\/Applications\/(Daru|plop)\.app\/Contents\/MacOS\/(Daru|plop)$/.test(server.command)
    && server.args[0] === path.join(path.dirname(server.command),'../Resources/app.asar/electron/mcp.cjs');
}
async function configure(file, client, info, action) {
  const original = await read(file);
  const config = original === undefined ? {} : JSON.parse(original);
  const field = client === 'vscode' ? 'servers' : 'mcpServers';
  if (!object(config) || (field in config && !object(config[field]))) throw Error('설정 형식이 달라요.');
  const servers = config[field] ?? {};
  const legacy = owns(servers.daru,info);
  if ('plop' in servers && (!owns(servers.plop,info) || legacy)) throw Error('같은 이름의 연결이 있어요.');
  const key = legacy ? 'daru' : 'plop';
  const old = servers[key];
  if (action === 'status') return {ok:true, mode: !old ? 'off' : old.args.includes('--read-only') ? 'read' : 'edit'};
  if (action === 'remove') {
    if (!old) return {ok:true,mode:'off',message:'등록된 연결이 없어요.'};
    delete servers[key];
  } else if (action === 'read' || action === 'edit') {
    servers[key] = {...old, ...(client === 'vscode' ? {type:'stdio'} : {}),
      command:info.command, args:action === 'read' ? [info.args[0],'--read-only'] : [info.args[0]], env:info.env};
  } else throw Error('지원하지 않는 요청이에요.');
  config[field] = servers;
  await fs.mkdir(path.dirname(file),{recursive:true});
  const temp = file + '.' + require('node:crypto').randomUUID();
  try {
    await fs.writeFile(temp, JSON.stringify(config,null,2)+'\n',{mode:0o600,flag:'wx'});
    if (await read(file) !== original || (original !== undefined && !(await fs.lstat(file)).isFile())) {
      throw Error('설정 파일이 바뀌었어요.');
    }
    await fs.rename(temp,file);
  } finally { await fs.unlink(temp).catch(()=>{}); }
  return {ok:true,mode:action==='remove'?'off':action,message:action==='remove'
    ? '등록을 해제했어요. 실행 중인 AI 앱을 종료하면 연결이 끊겨요.'
    : '설정을 저장했어요. AI 앱을 다시 열어 plop 도구를 확인하세요.'};
}
const connectClaude = (file,info) => configure(file,'desktop',info,'edit');
module.exports={connectionInfo,connectClaude,configPath,configure};
