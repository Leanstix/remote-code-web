import {test,expect,type Page} from '@playwright/test';
import {signOut} from './support';
const session={token:'private-account-token',user:{id:'user',email:'person@example.com'}};
async function fixture(page:Page){
 const requests:{path:string;method:string;authorization:string|undefined;body:any}[]=[];let devices:{id:string;name:string}[]=[];let relayClosed=false;
 await page.route('**/v1/**',async route=>{
  const request=route.request(),path=new URL(request.url()).pathname;
  requests.push({path,method:request.method(),authorization:request.headers().authorization,body:request.postDataJSON()});
  if(path==='/v1/auth/login'||path==='/v1/auth/register')return route.fulfill({json:session});
  expect(request.headers().authorization).toBe(`Bearer ${session.token}`);
  if(path==='/v1/devices')return route.fulfill({json:{devices}});
  if(path==='/v1/pairings/approve'){devices=[{id:'office',name:'Office laptop'}];return route.fulfill({json:{device:devices[0]}});}
  if(path==='/v1/devices/office'){devices=[];return route.fulfill({status:204});}
  if(path==='/v1/auth/logout')return route.fulfill({status:204});
  throw Error(`Unexpected request ${path}`);
 });
 await page.routeWebSocket('**/v1/connect',socket=>{socket.onMessage(raw=>{expect(JSON.parse(String(raw))).toEqual({type:'auth',role:'client',token:session.token});socket.send(JSON.stringify({type:'ready',protocolVersion:1}));socket.send(JSON.stringify({type:'sources',sources:[]}));});socket.onClose(()=>{relayClosed=true;});});
 await page.goto('/sign-in');
 const fill=async()=>{await page.getByRole('textbox',{name:'Email',exact:true}).fill(session.user.email);await page.getByLabel('Password',{exact:true}).fill('valid-password-123');};
 const login=async()=>{await fill();await page.getByRole('button',{name:'Sign in',exact:true}).click();await expect(page.getByRole('button',{name:'Account',exact:true})).toBeVisible();};
 return {requests,fill,login,get closed(){return relayClosed;}};
}
test('ACCOUNT-REGISTER validates fields then registers without persisting bearer tokens in browser storage',async({page})=>{
 const f=await fixture(page);await page.getByRole('button',{name:'Create an account'}).click();
 await page.getByRole('textbox',{name:'Email',exact:true}).fill('invalid');await page.getByLabel('Password',{exact:true}).fill('short');await page.getByRole('button',{name:'Create account',exact:true}).click();expect(f.requests).toHaveLength(0);
 await f.fill();await page.getByRole('button',{name:'Create account',exact:true}).click();await expect(page.getByRole('button',{name:'Account',exact:true})).toBeVisible();
 expect(f.requests[0]).toMatchObject({path:'/v1/auth/register',method:'POST',authorization:undefined,body:{email:session.user.email,password:'valid-password-123'}});
 expect(await page.evaluate(()=>({local:localStorage.length,session:sessionStorage.length,cookies:document.cookie}))).toEqual({local:0,session:0,cookies:''});
 await page.reload();await expect(page.getByRole('heading',{name:'Sign in'})).toBeVisible();
});
test('ACCOUNT-ERROR failed sign-in reports server reason and allows correction',async({page})=>{
 const f=await fixture(page);await page.route('**/v1/auth/login',route=>route.fulfill({status:401,json:{message:'Invalid email or password'}}));
 await f.fill();await page.getByRole('button',{name:'Sign in',exact:true}).click();await expect(page.getByRole('alert')).toHaveText('Invalid email or password');await expect(page.getByRole('button',{name:'Sign in',exact:true})).toBeEnabled();
 await page.getByRole('button',{name:'Create an account'}).click();await expect(page.getByRole('alert')).toHaveCount(0);
});
test('ACCOUNT-PAIR approves a workstation and cancels or confirms revocation with the account bearer',async({page})=>{
 const f=await fixture(page);await f.login();await expect(page.getByRole('heading',{name:'Connect your computer'})).toBeVisible();
 await page.getByRole('textbox',{name:'Code from your computer'}).fill('abc');await page.getByRole('button',{name:'Connect computer'}).click();await expect(page.getByRole('alert')).toContainText('too short');expect(f.requests.some(r=>r.path==='/v1/pairings/approve')).toBe(false);
 await page.getByRole('textbox',{name:'Code from your computer'}).fill('abcd1234');await page.getByRole('button',{name:'Connect computer'}).click();
 await expect(page.getByText('Connected Office laptop.',{exact:true})).toBeVisible();expect(f.requests.find(r=>r.path==='/v1/pairings/approve')?.body).toEqual({code:'ABCD1234'});
 await page.getByRole('button',{name:'Disconnect Office laptop'}).click();await page.getByRole('button',{name:'Keep it'}).click();expect(f.requests.some(r=>r.method==='DELETE')).toBe(false);
 await page.getByRole('button',{name:'Disconnect Office laptop'}).click();await page.getByRole('button',{name:'Disconnect',exact:true}).click();await expect(page.getByText('No computer is connected')).toBeVisible();expect(f.requests.filter(r=>r.method==='DELETE')).toHaveLength(1);
});
test('ACCOUNT-LOGOUT closes relay and invalidates the account token even if logout response fails',async({page})=>{
 const f=await fixture(page);await f.login();await page.route('**/v1/auth/logout',route=>route.abort('failed'));
 await signOut(page);await expect(page.getByRole('heading',{name:'Sign in'})).toBeVisible();await expect.poll(()=>f.closed).toBe(true);
});
