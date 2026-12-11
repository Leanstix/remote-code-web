import { test, expect } from '@playwright/test';

test('window gestures, multiline messages, and shortcuts reach the relay', async ({page}) => {
 const received: any[] = [];
 const source={id:'window:123:0',deviceId:'device-test',deviceName:'Test workstation',name:'Test editor',kind:'window',interactive:true};
 await page.routeWebSocket('**/v1/connect', socket => {
  socket.onMessage(raw => {
   const message=JSON.parse(String(raw));
   if(message.type==='auth') {socket.send(JSON.stringify({type:'ready',protocolVersion:1})); socket.send(JSON.stringify({type:'sources',sources:[source]}));}
   else if(message.type==='subscribe') {
    socket.send(JSON.stringify({type:'subscribed',deviceId:source.deviceId,sourceId:source.id}));
    socket.send(JSON.stringify({type:'frame',sourceId:source.id,frameId:7,width:1000,height:760,
      jpeg:'/9j/4AAQSkZJRgABAQAAAQABAAD/2wCEAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9PjsBCgsLDg0OHBAQHDsoIig7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O//AABEIAAEAAQMBEQACEQEDEQH/xAGiAAABBQEBAQEBAQAAAAAAAAAAAQIDBAUGBwgJCgsQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+gEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoLEQACAQIEBAMEBwUEBAABAncAAQIDEQQFITEGEkFRB2FxEyIygQgUQpGhscEJIzNS8BVictEKFiQ04SXxFxgZGiYnKCkqNTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqCg4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2dri4+Tl5ufo6ery8/T19vf4+fr/2gAMAwEAAhEDEQA/APZqAP8A/9k='}));
   } else {received.push(message);socket.send(JSON.stringify({type:'result',requestId:message.requestId,ok:true}));}
  });
 });
 await page.goto('/test/controls.html');
 await page.getByRole('button',{name:/Test editor/}).click();
 const image=page.getByRole('img',{name:'Shared application window'});
 await expect(image).toBeVisible();
 await image.click({position:{x:60,y:80}});
 await expect.poll(()=>received.at(-1)?.type).toBe('pointer');
 await image.hover();await page.mouse.wheel(0,120);
 await expect.poll(()=>received.at(-1)?.type).toBe('scroll');
 expect(received.at(-1)).toMatchObject({frameId:7,deltaX:0});
 // Chromium scales wheel pixels at mobile device scale; the wire remains bounded.
 expect(received.at(-1).deltaY).toBeGreaterThan(0);expect(received.at(-1).deltaY).toBeLessThanOrEqual(20);
 const box=(await image.boundingBox())!;
 await page.mouse.move(box.x+50,box.y+60);await page.mouse.down();
 await page.mouse.move(box.x+160,box.y+150,{steps:8});await page.mouse.up();
 await expect.poll(()=>received.at(-1)?.type).toBe('drag');
 expect(received.at(-1).points.length).toBeGreaterThan(2);
 expect(received.at(-1).frameId).toBe(7);
 const text=page.getByRole('textbox',{name:'Text for application'});
 await text.fill('First instruction\nSecond instruction');
 await page.getByRole('checkbox',{name:'Press Enter after typing'}).uncheck();
 await page.getByRole('button',{name:'Send ↵',exact:true}).click();
 await expect.poll(()=>received.at(-1)?.type).toBe('input');
 expect(received.at(-1)).toMatchObject({text:'First instruction\nSecond instruction',enter:false});
 await page.getByText('Keyboard shortcuts',{exact:true}).click();
 await page.getByRole('button',{name:'Command palette',exact:true}).click();
 await expect.poll(()=>received.at(-1)?.type).toBe('key');
 expect(received.at(-1)).toMatchObject({key:'P',modifiers:['Primary','Shift']});
 await page.getByRole('button',{name:'Pan preview'}).click();
 const count=received.length;
 await image.click({position:{x:40,y:50}});
 expect(received).toHaveLength(count);
});
