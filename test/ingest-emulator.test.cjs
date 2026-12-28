const test = require("node:test");
const assert = require("node:assert/strict");
const {submitWish,createFirebaseStore} = require("../lib/wish-service.cjs");
const {createRestClient}=require("../lib/firebase-rest.cjs");
const host=process.env.FIREBASE_DATABASE_EMULATOR_HOST;
if(!/^127\.0\.0\.1:\d+$/.test(host||""))throw Error("Emulador local requerido");
const project="demo-esfera-methanex";
const now=Math.floor(Date.now()/1000);
const enc=o=>Buffer.from(JSON.stringify(o)).toString("base64url");
const token=enc({alg:"none",typ:"JWT"})+"."+enc({iss:"https://securetoken.google.com/"+project,aud:project,iat:now,exp:now+3600,auth_time:now,sub:"ingest",user_id:"ingest",firebase:{sign_in_provider:"password",identities:{}}})+".";
test("REST emisor: ETags reales, reintento y aislamiento",async()=>{
 const emulator="http://"+host;
 const seed=await fetch(emulator+"/.json?ns="+project+"-default-rtdb",{method:"PUT",headers:{Authorization:"Bearer owner","Content-Type":"application/json"},body:JSON.stringify({esfera_roles:{ingest:"ingest"},esfera_deseos:{settings:{moderationMode:"manual"}}})});
 assert.equal(seed.ok,true);
 const fetcher=async(url,options)=>{
   const path=new URL(url);
   assert.equal(path.hostname,"vela-compartida-01a14bed-default-rtdb.firebaseio.com");
   path.searchParams.set("ns",project+"-default-rtdb");
   return fetch(emulator+path.pathname+path.search,options);
 };
 const client=createRestClient({tokenProvider:async()=>token,fetcher});
 const store=createFirebaseStore(client);
 const body={author:"Usuario de prueba",message:"Carta de prueba",paper:4,requestId:"c".repeat(32)};
 const first=await submitWish({body,store,rateKey:"b".repeat(64),limit:20,now:Date.now()});
 assert.equal(first.status,"pending");
 const second=await submitWish({body,store,rateKey:"b".repeat(64),limit:20,now:Date.now()});
 assert.deepEqual(first,second);
 await assert.rejects(client.get("wishes"));
});
