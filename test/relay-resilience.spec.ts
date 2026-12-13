import {test,expect,type Page} from '@playwright/test';
import { showKeys, status } from './support';
const imageData='/9j/4AAQSkZJRgABAQAAAQABAAD/2wCEAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9PjsBCgsLDg0OHBAQHDsoIig7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O//AABEIAAEAAQMBEQACEQEDEQH/xAGiAAABBQEBAQEBAQAAAAAAAAAAAQIDBAUGBwgJCgsQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+gEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoLEQACAQIEBAMEBwUEBAABAncAAQIDEQQFITEGEkFRB2FxEyIygQgUQpGhscEJIzNS8BVictEKFiQ04SXxFxgZGiYnKCkqNTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqCg4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2dri4+Tl5ufo6ery8/T19vf4+fr/2gAMAwEAAhEDEQA/APZqAP8A/9k=';
const source={id:'window-a',deviceId:'office',deviceName:'Office',name:'Editor A',kind:'window',interactive:true};
const alternate={...source,id:'window-b',name:'Editor B'};
async function fixture(page:Page,readonly=false){
 let socket:any;const sent:any[]=[];let count=0;let autoSubscribe=true;
 const sources=[{...source,interactive:!readonly},alternate];
 const frame=(id=source.id,frameId=7)=>({type:'frame',sourceId:id,frameId,width:1000,height:760,jpeg:imageData});
 await page.routeWebSocket('**/v1/connect',ws=>{
  socket=ws;count++;
  ws.onMessage(raw=>{
   const m=JSON.parse(String(raw));sent.push(m);
   if(m.type==='auth'){ws.send(JSON.stringify({type:'ready',protocolVersion:1,inputInterval:0}));ws.send(JSON.stringify({type:'sources',sources}));}
   if(m.type==='subscribe'&&autoSubscribe){ws.send(JSON.stringify({type:'subscribed',deviceId:m.deviceId,sourceId:m.sourceId}));ws.send(JSON.stringify(frame(m.sourceId)));}
  });
 });
 await page.goto('/test/controls.html');
 const select=async(name='Editor A')=>{const back=page.getByRole('button',{name:'Back to shared list'});if(await back.isVisible())await back.click();await page.getByRole('button',{name:new RegExp(`^${name}`)}).click();};
 await select();await expect(page.getByRole('img',{name:'Shared application window'})).toBeVisible();
 if(!readonly)await showKeys(page);
 return {sent,sources,frame,select,send:(message:object)=>socket.send(JSON.stringify(message)),raw:(message:string)=>socket.send(message),close:(code:number)=>socket.close({code}),hold:()=>{autoSubscribe=false;},get connections(){return count;}};
}
const key=(page:Page)=>page.getByRole('button',{name:'Enter',exact:true});

test('WEB-PENDING only the matching acknowledgment releases the next input, and a failure drops what was waiting',async({page})=>{
 const f=await fixture(page);await key(page).click();const request=f.sent.at(-1);
 const keys=()=>f.sent.filter(m=>m.type==='key');
 await key(page).click();f.send({type:'result',requestId:'not-this-request',ok:true});
 await expect(page.getByText('Sending…',{exact:true})).toBeVisible();expect(keys()).toHaveLength(1);
 f.send({type:'result',requestId:request.requestId,ok:true});await expect.poll(()=>keys().length).toBe(2);
 await key(page).click();f.send({type:'result',requestId:keys()[1].requestId,ok:false,error:'Window lost focus'});
 await expect(page.getByText('Window lost focus',{exact:true})).toBeVisible();expect(keys()).toHaveLength(2);
 await key(page).click();await expect.poll(()=>keys().length).toBe(3);
});

test('WEB-ACCESS read-only windows disable all application input',async({page})=>{
 const f=await fixture(page,true);const image=page.getByRole('img',{name:'Shared application window'});
 await expect(key(page)).toHaveCount(0);await expect(page.getByRole('textbox')).toHaveCount(0);await expect(page.getByText(/View only\. Share it again/)).toBeVisible();
 await image.click();await page.keyboard.type('ls');await image.hover();await page.mouse.wheel(0,120);
 expect(f.sent.filter(m=>['pointer','key','scroll','drag','input'].includes(m.type))).toHaveLength(0);
});

test('WEB-CLOSE source closure removes pixels and prevents further commands',async({page})=>{
 const f=await fixture(page);f.send({type:'source.closed'});
 await expect(page.getByRole('img',{name:'Shared application window'})).toHaveCount(0);await expect(key(page)).toHaveCount(0);
});

test('WEB-SUBSCRIBE late acknowledgments and media cannot activate a newly selected source',async({page})=>{
 const f=await fixture(page);f.hold();await f.select('Editor B');
 f.send({type:'subscribed',deviceId:source.deviceId,sourceId:source.id});f.send(f.frame());
 await expect(key(page)).toHaveCount(0);await expect(page.getByRole('img',{name:'Shared application window'})).toHaveCount(0);
 f.send({type:'subscribed',deviceId:alternate.deviceId,sourceId:alternate.id});f.send(f.frame(alternate.id,9));
 await expect(key(page)).toBeEnabled();await page.getByRole('img',{name:'Shared application window'}).click();
 await expect.poll(()=>f.sent.at(-1)?.frameId).toBe(9);
});

test('WEB-CORRELATION results from a previous source cannot settle a newer source operation',async({page})=>{
 const f=await fixture(page);await key(page).click();const first=f.sent.at(-1);await f.select('Editor B');
 await expect(key(page)).toBeEnabled();await key(page).click();const second=f.sent.at(-1);
 expect(second.requestId).not.toBe(first.requestId);await key(page).click();
 const keys=()=>f.sent.filter(m=>m.type==='key').length;
 f.send({type:'result',requestId:first.requestId,ok:true});await page.waitForTimeout(100);expect(keys()).toBe(2);
 f.send({type:'result',requestId:second.requestId,ok:true});await expect.poll(keys).toBe(3);
});

test('WEB-DRAG a gesture leaving the image is cancelled without native input',async({page})=>{
 const f=await fixture(page);const box=(await page.getByRole('img',{name:'Shared application window'}).boundingBox())!;
 await page.mouse.move(box.x+30,box.y+30);await page.mouse.down();await page.mouse.move(box.x-20,box.y+30);await page.mouse.up();
 await expect(page.getByText('Drag cancelled outside the shared window.')).toBeVisible();expect(f.sent.some(m=>m.type==='drag')).toBe(false);
});

test('WEB-RECONNECT reconnects and resubscribes without resending uncertain input',async({page})=>{
 await page.clock.install();const f=await fixture(page);await key(page).click();f.close(1011);
 await expect(status(page, /Disconnected · reconnecting/)).toBeVisible();await expect(key(page)).toHaveCount(0);
 await page.clock.runFor(3000);await expect.poll(()=>f.connections).toBe(2);await expect(key(page)).toBeEnabled();
 expect(f.sent.filter(m=>m.type==='key')).toHaveLength(1);
});

test('WEB-REVOKE policy rejection requires sign-in without reconnect attempts',async({page})=>{
 await page.clock.install();const f=await fixture(page);f.close(1008);
 await expect(status(page, 'Sign in again to reconnect')).toBeVisible();await page.clock.runFor(30_000);
 expect(f.connections).toBe(1);await expect(key(page)).toHaveCount(0);
});
for(const [index,malformed] of ['{bad','null','[]',JSON.stringify({type:'sources',sources:null}),JSON.stringify({type:'sources',sources:[null]}),JSON.stringify({type:'sources',sources:[{...source,keepUnlocked:'yes'}]}),JSON.stringify({type:'ready',protocolVersion:2}),JSON.stringify({type:'ready',protocolVersion:1,inputInterval:60_000}),JSON.stringify({type:'frame',sourceId:source.id,frameId:1,width:0,height:100,jpeg:imageData}),JSON.stringify({type:'screen',sourceId:source.id,text:{unsafe:true}}),JSON.stringify({type:'result',requestId:'r',ok:'yes'})].entries()){
 test(`WEB-PROTOCOL malformed data fails closed case ${index+1}`,async({page})=>{
  await page.clock.install();const errors:Error[]=[];page.on('pageerror',error=>errors.push(error));const f=await fixture(page);
  f.raw(malformed);await expect(status(page, /Relay protocol error/)).toBeVisible();await page.clock.runFor(30_000);
  await expect(key(page)).toHaveCount(0);expect(f.connections).toBe(1);expect(errors).toHaveLength(0);
 });
}


test('WEB-TOUCH taps or clicks produce one normalized pointer and right-clicks remain explicit',async({page,isMobile})=>{
 const f=await fixture(page);const image=page.getByRole('img',{name:'Shared application window'});const bounds=(await image.boundingBox())!;
 if(isMobile)await page.touchscreen.tap(bounds.x+bounds.width/2,bounds.y+bounds.height/2);else await image.click();
 await expect.poll(()=>f.sent.filter(m=>m.type==='pointer').length).toBe(1);const pointer=f.sent.at(-1);
 expect(pointer).toMatchObject({type:'pointer',frameId:7,button:'left'});expect(pointer.x).toBeCloseTo(.5,1);expect(pointer.y).toBeCloseTo(.5,1);
 f.send({type:'result',requestId:pointer.requestId,ok:true});await expect(key(page)).toBeEnabled();
 await image.click({button:'right'});await expect.poll(()=>f.sent.at(-1)?.button).toBe('right');
});

test('WEB-FRAME a drag keeps its original image reference when newer frames arrive',async({page})=>{
 const f=await fixture(page);const box=(await page.getByRole('img',{name:'Shared application window'}).boundingBox())!;
 await page.mouse.move(box.x+30,box.y+30);await page.mouse.down();f.send(f.frame(source.id,9));
 await page.mouse.move(box.x+100,box.y+100,{steps:5});await page.mouse.up();
 await expect.poll(()=>f.sent.at(-1)?.type).toBe('drag');expect(f.sent.at(-1).frameId).toBe(7);
});

test('WEB-INVENTORY accepts aggregated source lists from several paired workstations',async({page})=>{
 const f=await fixture(page);const back=page.getByRole('button',{name:'Back to shared list'});if(await back.isVisible())await back.click();
 f.send({type:'sources',sources:Array.from({length:64},(_,i)=>({...source,id:`window-${i%32}`,deviceId:`device-${Math.floor(i/32)}`,name:`Editor ${i}`}))});
 await expect(page.getByRole('button',{name:/Editor 63/})).toBeVisible();await expect(page.getByText(/Relay protocol error/)).toHaveCount(0);
});
