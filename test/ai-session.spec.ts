import { test, expect } from '@playwright/test';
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
  await page.getByRole('button', { name: /^Codex conversation/ }).click();
  await expect(page.getByLabel('Terminal output')).toContainText('Original response');
  expect(await page.getByLabel('Terminal output').evaluate(element=>element.scrollWidth<=element.clientWidth+1)).toBe(true);
  await page.getByRole('textbox', { name: 'Message to AI session' }).fill('Continue the task');
  expect(inputs).toHaveLength(0);
  await page.getByRole('button', { name: 'Send ↵', exact: true }).click();
  await expect.poll(() => inputs.length).toBe(1);
  expect(inputs[0]).toMatchObject({ text: 'Continue the task', enter: true });
  await expect(page.getByLabel('Terminal output')).toContainText('Continued the task');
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
 await page.goto('/test/controls.html');await page.getByRole('button',{name:/^AI workspace · project/}).click();
 await expect(page.getByRole('button',{name:'Previous Claude taskClaude Code'})).toBeVisible();
 await page.getByRole('button',{name:'New Claude Code',exact:true}).click();
 await expect(page.getByRole('textbox',{name:'Message to AI session'})).toBeEnabled();
 await page.getByRole('textbox',{name:'Message to AI session'}).fill('Continue Claude');await page.getByRole('button',{name:'Send ↵',exact:true}).click();
 await expect(page.getByLabel('Terminal output')).toContainText('Response to Continue Claude');
 await page.getByRole('button',{name:'AI workspace',exact:true}).click();
 await page.getByRole('button',{name:'New Codex',exact:true}).click();
 await expect(page.getByLabel('Terminal output')).toContainText('Ready codex-2');
 await page.getByRole('button',{name:'AI workspace',exact:true}).click();
 await page.getByRole('button',{name:'Previous Claude taskClaude Code'}).click();
 await expect(page.getByLabel('Terminal output')).toContainText('Ready claude-3');
 expect(commands).toEqual(['/new claude','/new codex','/open claude previous']);
 expect(prompts).toEqual([{sourceId:'claude-1',text:'Continue Claude'}]);
});
