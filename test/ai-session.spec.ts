import { test, expect } from '@playwright/test';
import { openSource } from './support';
test('AI text sessions show history and send complete prompts without needing a remote click', async ({ page }) => {
  const inputs: any[] = [];
  const source = { id: 'chat', deviceId: 'device', deviceName: 'Laptop', name: 'Codex conversation', kind: 'chat', interactive: true };
  await page.routeWebSocket('**/v1/connect', socket => socket.onMessage(raw => {
    const message = JSON.parse(String(raw));
    const send = (value: object) => socket.send(JSON.stringify(value));
    if (message.type === 'auth') { send({ type: 'ready', protocolVersion: 1 }); send({ type: 'sources', sources: [source] }); }
    if (message.type === 'subscribe') { send({ type: 'subscribed', deviceId: source.deviceId, sourceId: source.id }); send({ type: 'screen', sourceId: source.id, text: 'You\nOriginal prompt\n\nCodex\nOriginal response ' + 'long response text '.repeat(100) }); }
    if (message.type === 'input') { inputs.push(message); send({ type: 'result', requestId: message.requestId, ok: true }); send({ type: 'screen', sourceId: source.id, text: 'Codex\nContinued the task' }); }
  }));
  await page.goto('/test/controls.html');
  await openSource(page, /^Codex conversation/);
  await expect(page.getByRole('log')).toContainText('Original response');
  expect(await page.getByRole('log').evaluate(element=>element.scrollWidth<=element.clientWidth+1)).toBe(true);
  await page.getByRole('textbox', { name: 'Message to AI session' }).fill('Continue the task');
  expect(inputs).toHaveLength(0);
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect.poll(() => inputs.length).toBe(1);
  expect(inputs[0]).toMatchObject({ text: 'Continue the task', enter: true });
  await expect(page.getByRole('log')).toContainText('Continued the task');
  await expect(page.getByRole('img')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Keys', exact: true })).toHaveCount(0);
});

test('one AI workspace starts either provider remotely and keeps conversations separate',async({page})=>{
 const workspace={id:'workspace',deviceId:'device',deviceName:'Laptop',name:'AI workspace · project',kind:'chat',interactive:true,aiWorkspace:true};
 const sources:any[]=[workspace],commands:string[]=[],prompts:any[]=[];
 let selected='workspace';
 await page.routeWebSocket('**/v1/connect',socket=>socket.onMessage(raw=>{
  const m=JSON.parse(String(raw));const send=(value:object)=>socket.send(JSON.stringify(value));
  if(m.type==='auth'){send({type:'ready',protocolVersion:1});send({type:'sources',sources});}
  if(m.type==='subscribe'){
   selected=m.sourceId;send({type:'subscribed',deviceId:'device',sourceId:selected});
   send({type:'screen',sourceId:selected,text:selected==='workspace'?'Project conversations':'Ready '+selected,...(selected==='workspace'?{sessions:[{provider:'claude',id:'previous',name:'Previous Claude task'}]}:{})});
  }
  if(m.type==='input'){
   if(selected==='workspace'){
    commands.push(m.text);
    const provider=m.text.includes('claude')?'claude':'codex';
    const child={...workspace,id:provider+'-'+commands.length,name:provider+' remote conversation',aiWorkspace:false,workspaceId:workspace.id,provider};
    sources.push(child);send({type:'sources',sources});send({type:'result',requestId:m.requestId,ok:true,openedSourceId:child.id});
   }else{prompts.push({sourceId:selected,text:m.text});send({type:'result',requestId:m.requestId,ok:true});send({type:'screen',sourceId:selected,text:'Response to '+m.text});}
  }
 }));
 const button=(name:string)=>page.getByRole('button',{name,exact:true}).filter({visible:true}).last();
 const list=async()=>{const open=button('Conversations');if(await open.count())await open.click();};
 await page.goto('/test/controls.html');await openSource(page,/^project/);
 await expect(page.getByRole('button',{name:/^Previous Claude task/})).toBeVisible();
 await page.getByRole('button',{name:'New Claude Code',exact:true}).click();
 await expect(page.getByRole('textbox',{name:'Message to AI session'})).toBeEnabled();
 await page.getByRole('textbox',{name:'Message to AI session'}).fill('Continue Claude');await page.getByRole('button',{name:'Send',exact:true}).click();
 await expect(page.getByRole('log')).toContainText('Response to Continue Claude');
 await list();await button('New Codex').click();
 await expect(page.getByRole('log')).toContainText('Ready codex-2');
 await list();await page.getByRole('button',{name:/^Previous Claude task/}).filter({visible:true}).last().click();
 await expect(page.getByRole('log')).toContainText('Ready claude-3');
 expect(commands).toEqual(['/new claude','/new codex','/open claude previous']);
 expect(prompts).toEqual([{sourceId:'claude-1',text:'Continue Claude'}]);
});

test('permissions, model and reasoning are changed from the conversation', async ({ page }) => {
  const inputs: string[] = [], errors: string[] = [];
  let refuse = false;
  const source = { id: 'chat', deviceId: 'device', deviceName: 'Laptop', name: 'Claude · Task', kind: 'chat', provider: 'claude', status: 'ready', interactive: true, settings: [
    { id: 'permissions', value: 'default', options: [{ value: 'default', label: 'Ask first', about: 'Asks before it runs commands or changes files.' }, { value: 'auto', label: 'Auto', about: 'Works without asking.' }] },
    { id: 'model', value: 'opus', options: [{ value: 'opus', label: 'Opus 5.5' }, { value: 'haiku', label: 'Haiku 4.5' }] },
    { id: 'effort', options: [{ value: 'low', label: 'Low' }, { value: 'high', label: 'High' }] }] as any[] };
  let update = (_: object) => {};
  page.on('pageerror', error => errors.push(error.message));
  await page.routeWebSocket('**/v1/connect', socket => { update = value => socket.send(JSON.stringify(value)); socket.onMessage(raw => {
    const message = JSON.parse(String(raw)), send = update;
    if (message.type === 'auth') { send({ type: 'ready', protocolVersion: 1 }); send({ type: 'sources', sources: [source] }); }
    if (message.type === 'subscribe') { send({ type: 'subscribed', deviceId: 'device', sourceId: 'chat' }); send({ type: 'screen', sourceId: 'chat', text: 'Hello', messages: [{ who: 'assistant', text: 'Hello' }] }); }
    if (message.type !== 'input') return;
    inputs.push(message.text);
    if (refuse) { send({ type: 'result', requestId: message.requestId, ok: false, error: 'Claude Code does not offer that.' }); return; }
    const [, id, value] = message.text.split(' ');
    source.settings = source.settings.map(item => item.id === id ? { ...item, value } : item);
    send({ type: 'result', requestId: message.requestId, ok: true }); send({ type: 'sources', sources: [source] });
  }); });
  await page.goto('/test/controls.html'); await openSource(page, /^Claude · Task/);
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await expect(button('Reasoning: set on the computer')).toBeVisible();
  await page.getByRole('textbox', { name: 'Message to AI session' }).fill('Unsent words');
  await button('Permissions: Ask first').click();
  const dialog = page.getByRole('dialog', { name: 'What it may do without asking' });
  await expect(dialog.getByRole('button', { name: /^Ask first/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(dialog).toContainText('Laptop remembers this for the project.');
  await dialog.getByRole('button', { name: /^Ask first/ }).click(); await expect(dialog).toHaveCount(0); expect(inputs).toEqual([]);
  await button('Permissions: Ask first').click(); await dialog.getByRole('button', { name: /^Auto/ }).click();
  await expect(button('Permissions: Auto')).toBeVisible(); await expect(page.getByText('Permissions: Auto.')).toBeVisible();
  await button('Model: Opus 5.5').click(); await page.getByRole('button', { name: 'Haiku 4.5', exact: true }).click(); await expect(button('Model: Haiku 4.5')).toBeVisible();
  refuse = true;
  await button('Reasoning: set on the computer').click(); await page.getByRole('button', { name: 'High', exact: true }).click();
  await expect(page.getByText('Claude Code does not offer that.')).toBeVisible(); await expect(button('Reasoning: set on the computer')).toBeVisible();
  expect(inputs).toEqual(['/set permissions auto', '/set model haiku', '/set effort high']);
  await expect(page.getByRole('textbox', { name: 'Message to AI session' })).toHaveValue('Unsent words');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  update({ type: 'sources', sources: [{ ...source, settings: undefined }] }); await expect(page.getByRole('group', { name: 'Assistant settings' })).toHaveCount(0);
  update({ type: 'sources', sources: [{ ...source, interactive: false }] }); await expect(page.getByText('You can watch this')).toBeVisible(); await expect(page.getByRole('group', { name: 'Assistant settings' })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a conversation open in VS Code is named in the list, followed, and answered only after it is closed there', async ({ page }) => {
  const workspace = { id: 'workspace', deviceId: 'device', deviceName: 'Laptop', name: 'AI workspace · project', kind: 'chat', interactive: true, aiWorkspace: true };
  const child = { ...workspace, id: 'live', name: 'Claude Code · Weekly planning', aiWorkspace: false, workspaceId: 'workspace', provider: 'claude', sessionId: 's1', status: 'working', openIn: 'VS Code' };
  let send = (_: object) => {}, sources: object[] = [workspace];
  const say = (...texts: string[]) => send({ type: 'screen', sourceId: 'live', text: texts.join('\n'), messages: texts.map(text => ({ who: 'assistant', text })) });
  await page.routeWebSocket('**/v1/connect', socket => { send = value => socket.send(JSON.stringify(value)); socket.onMessage(raw => {
    const message = JSON.parse(String(raw));
    if (message.type === 'auth') { send({ type: 'ready', protocolVersion: 1 }); send({ type: 'sources', sources }); }
    if (message.type === 'subscribe') { send({ type: 'subscribed', deviceId: 'device', sourceId: message.sourceId });
      if (message.sourceId === 'live') say('Looking at the calendar');
      else send({ type: 'screen', sourceId: 'workspace', text: 'Choose', sessions: [{ provider: 'claude', id: 's1', name: 'Weekly planning', status: 'working', openIn: 'VS Code' }, { provider: 'codex', id: 's2', name: 'Paused task', status: 'ready', openIn: 'a terminal' }, { provider: 'claude', id: 's3', name: 'Older task' }] }); }
    if (message.type === 'input') { sources = [workspace, child]; send({ type: 'sources', sources }); send({ type: 'result', requestId: message.requestId, ok: true, openedSourceId: 'live' }); }
  }); });
  await page.goto('/test/controls.html'); await openSource(page, /^project/);
  const listed = (name: RegExp) => page.getByRole('button', { name }).filter({ visible: true }).last();
  await expect(listed(/^Paused task/)).toContainText('Codex · Open in a terminal'); await expect(listed(/^Older task/)).toHaveText(/Claude Code$/);
  await expect(listed(/^Weekly planning/)).toContainText('Claude Code · Working in VS Code'); await listed(/^Weekly planning/).click();
  const box = page.getByRole('textbox', { name: 'Message to AI session' });
  await expect(page.getByText('This is open in VS Code on Laptop')).toBeVisible();
  // A narrow chat leaves the state of the connection out.
  if (page.viewportSize()!.width > 800) await expect(page.getByText('Live, watch only')).toBeVisible();
  await expect(box).toHaveCount(0); await expect(page.getByRole('button', { name: 'Stop', exact: true })).toHaveCount(0);
  say('Looking at the calendar', 'Monday is full'); await expect(page.getByRole('log')).toContainText('Monday is full');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  send({ type: 'sources', sources: [workspace, { ...child, status: 'ready', openIn: undefined }] });
  await expect(box).toBeEnabled(); await expect(page.getByText('This is open in VS Code')).toHaveCount(0);
});
