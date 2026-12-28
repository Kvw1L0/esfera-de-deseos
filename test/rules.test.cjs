const test = require("node:test");
const assert = require("node:assert/strict");
const project = "demo-esfera-methanex";
const host = process.env.FIREBASE_DATABASE_EMULATOR_HOST;
if (!/^127\.0\.0\.1:\d+$/.test(host || "")) {
  throw Error("Estas pruebas solo se pueden ejecutar en el emulador local.");
}
// UNSECURED JWT is accepted only by Firebase Emulator. No token is used outside localhost.
const token=(sub,role)=>{
  const now=Math.floor(Date.now()/1000);
  const encode=o=>Buffer.from(JSON.stringify(o)).toString("base64url");
  return encode({alg:"none",typ:"JWT"})+"."+encode({iss:"https://securetoken.google.com/"+project,aud:project,iat:now,exp:now+3600,auth_time:now,sub,user_id:sub,firebase:{sign_in_provider:"custom",identities:{}},...(role?{esferaRole:role}:{})})+".";
};
function client(auth) {
  return async(path, method="GET", data, query={})=>{
    const params = new URLSearchParams({ns:project+"-default-rtdb",...query});
    if(auth&&auth!=="owner")params.set("auth",auth);
    const url="http://"+host+"/"+path+".json?"+params;
    const response=await fetch(url,{method,headers:{"content-type":"application/json",...(auth==="owner"?{Authorization:"Bearer owner"}:{})},...(data===undefined?{}:{body:JSON.stringify(data)}),signal:AbortSignal.timeout(5000)});
    return {ok:response.ok,status:response.status,body:await response.json()};
  };
}
test("reglas: participante, operador de pantalla, administrador y emisor",async()=>{
  const root="esfera_deseos", w={id:"w1",author:"Prueba",message:"Libro",paper:5,status:"approved",createdAt:1000};
  const pending={...w,id:"w2",status:"pending"};
  const owner=client("owner"), anon=client(), user=client(token("participant"));
  const screen=client(token("screen")), admin=client(token("operator"));
  const service=client(token("ingest")), santa=client(token("santa")), impostor=client(token("other","ingest"));
  const pass=async(p)=>{let r=await p;assert.equal(r.ok,true,JSON.stringify(r));return r.body};
  const fail=async(p)=>{let r=await p;assert.equal(r.ok,false,JSON.stringify(r));assert.ok([401,403].includes(r.status),JSON.stringify(r));};
  await pass(owner("","PUT",{[root]:{wishes:{w1:w,w2:pending},settings:{moderationMode:"manual"},commands:{shake:1000}},methanex:{sentinel:true},esfera_roles:{screen:"display",operator:"admin",ingest:"ingest",santa:"santa"}}));
  for(const db of [anon,user]){
    await fail(db(""));
    await fail(db(root+"/wishes"));
    await fail(db(root+"/wishes/w3","PUT",{...w,id:"w3"}));
    await fail(db(root+"/wishes/w1","DELETE"));
    await fail(db(root+"/commands/shake","PUT",1000));
  }
  await fail(screen(root+"/wishes"));
  const visible=await pass(screen(root+"/wishes","GET",undefined,{orderBy:'"status"',equalTo:'"approved"'}));
  assert.deepEqual(Object.keys(visible),["w1"]);
  await fail(screen(root+"/wishes/w2"));
  await pass(screen(root+"/settings"));
  await fail(screen(root+"/wishes/w2","PATCH",{status:"approved"}));
  await pass(admin(root+"/wishes"));
  await pass(admin(root+"/wishes/w2","PATCH",{status:"approved"}));
  await pass(admin(root+"/settings/moderationMode","PUT","auto"));
  await fail(admin(root+"/settings/moderationMode","PUT","hacked"));
  await pass(admin(root+"/commands/fireworks","PUT",1234));
  await fail(admin(""));
  await fail(admin("methanex"));
  assert.equal(await pass(admin("esfera_roles/operator")),"admin");
  await fail(admin("esfera_roles/santa"));
  await fail(user("esfera_roles/participant","PUT","admin"));
  await fail(service(root+"/wishes"));
  await pass(service(root+"/settings/moderationMode"));
  await pass(service(root+"/wishes/w3"));
  await pass(service(root+"/wishes/w3","PUT",{...w,id:"w3"}));
  await fail(service(root+"/wishes/w3","PUT",{...w,id:"w3",message:"Otro"}));
  await fail(service(root+"/wishes/w4","PUT",{...w,id:"w4",paper:6}));
  await fail(service(root+"/wishes/w5","PUT",{...w,id:"w5",extra:"no"}));
  await fail(service(root+"/wishes/w3","DELETE"));
  await pass(service(root+"/commands/shake","PUT",1200));
  await fail(service(root+"/commands/fireworks","PUT",1200));
  await fail(service(root+"/settings/moderationMode","PUT","manual"));
  const ratePath=root+"/privateRate/"+"a".repeat(64);
  await pass(service(ratePath,"PUT",{begin:1000,count:1}));
  await fail(admin(ratePath));
  await fail(impostor(ratePath));
  await pass(santa(root+"/wishes"));
  await pass(santa(root+"/settings/moderationMode"));
  await fail(santa(root+"/commands/fireworks","PUT",1234));
  await fail(santa(root+"/wishes/w1","PUT",{...w,message:"Cambio"}));
  await fail(santa(root+"/wishes/w1","DELETE"));
  await pass(santa(root+"/wishes","DELETE"));
});
