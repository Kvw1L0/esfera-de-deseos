"use strict";
const PROJECT_URL = "https://vela-compartida-01a14bed-default-rtdb.firebaseio.com";
const WEB_API_KEY = "AIzaSyClGXO8Xz08-qdUva_FZFKZk_Ig8tfAJgE";

// A Firebase Authentication user with only scoped RTDB rules. No IAM key.
function createRestClient({env=process.env, fetcher=fetch, clock=Date.now, tokenProvider}={}) {
  let cache, pending;
  async function token() {
    if(tokenProvider) return tokenProvider();
    if(cache && cache.until>clock()+60000) return cache.token;
    if(!pending) pending=(async()=>{
      if(!env.FIREBASE_BACKEND_EMAIL || !env.FIREBASE_BACKEND_PASSWORD) throw Error("Missing Firebase technical account");
      const res=await fetcher("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key="+encodeURIComponent(WEB_API_KEY),{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:env.FIREBASE_BACKEND_EMAIL,password:env.FIREBASE_BACKEND_PASSWORD,returnSecureToken:true}),
        redirect:"error",signal:AbortSignal.timeout(8000)
      });
      if(!res.ok) throw Error("Authentication rejected");
      const body=await res.json(), duration=Number(body.expiresIn);
      if(!body.idToken||!Number.isFinite(duration)||duration<=0) throw Error("Invalid authentication response");
      cache={token:body.idToken,until:clock()+duration*1000};
      return cache.token;
    })().finally(()=>{pending=null});
    return pending;
  }
  async function request(path,options={}) {
    if (!/^(?:settings\/moderationMode|commands\/shake|wishes\/w_[a-f0-9]{40}|privateRate\/[a-f0-9]{64})$/.test(path)) throw Error("Path not permitted");
    const auth=await token();
    return fetcher(PROJECT_URL+"/esfera_deseos/"+path+".json?auth="+encodeURIComponent(auth),{...options,redirect:"error",cache:"no-store",signal:options.signal||AbortSignal.timeout(7000)});
  }
  async function get(path){
    const r=await request(path);
    if(!r.ok)throw Error("Firebase read rejected");
    return r.json();
  }
  async function cas(path,decide){
    for(let attempt=0;attempt<8;attempt++){
      const r=await request(path,{headers:{"X-Firebase-ETag":"true"}});
      if(!r.ok)throw Error("Firebase conditional read rejected");
      const current=await r.json(), tag=r.headers.get("etag");
      if(!tag||tag==="*")throw Error("Missing database version");
      const next=decide(current);
      if(next===undefined)return {committed:false,value:current};
      const write=await request(path,{method:"PUT",headers:{"Content-Type":"application/json","if-match":tag},body:JSON.stringify(next)});
      if(write.status===412)continue;
      if(!write.ok)throw Error("Firebase conditional write rejected");
      return {committed:true,value:next};
    }
    throw Error("Database contention");
  }
  return {request,get,cas};
}
module.exports={createRestClient};
