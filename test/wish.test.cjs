const test = require("node:test");
const assert = require("node:assert/strict");
const { handle, HttpError } = require("../lib/wish-service.cjs");
const env = { ESFERA_RATE_SECRET: "example-test-secret-not-for-production-123" };
const request = (body = {}) => ({
  method:"POST", headers:{"content-type":"application/json"}, socket:{remoteAddress:"127.0.0.1"},
  body:{ author:"Niño de prueba", message:"Quiero un libro", paper:5, requestId:"a".repeat(32), ...body }
});
function fixture(mode="auto"){
  const saved = new Map(); let uses=0;
  return { saved, store:{
    async consumeRate(_, __, limit){ if (++uses > limit) throw new HttpError(429,"limit"); },
    async moderationMode(){return mode;},
    async createOnce(id, value){ if (!saved.has(id)) saved.set(id, value); return saved.get(id); }
  } };
}
test("conserva el papel elegido y el estado automático sin devolver datos de la carta", async () => {
  const {saved,store}=fixture();
  const response=await handle(request(),{store,env,now:1000});
  assert.deepEqual(Object.keys(response).sort(),["id","status"]);
  assert.equal(response.status,"approved");
  assert.equal(saved.get(response.id).paper,5);
});
test("moderación manual la decide el servidor, no el cliente", async () => {
  const {store}=fixture("manual");
  assert.equal((await handle(request(),{store,env})).status,"pending");
  await assert.rejects(handle(request({status:"approved"}),{store,env}), e=>e.status===400);
});
test("rechaza campos arbitrarios, papeles inválidos, mensajes largos y palabras bloqueadas",async()=>{
  const {store,saved}=fixture();
  for(const body of [{paper:6},{paper:1.5},{message:"x".repeat(141)},{author:" "},{message:"idiota"},{requestId:"foo"},{path:"/"}]){
    await assert.rejects(handle(request(body),{store,env}),e=>[400,422].includes(e.status));
  }
  assert.equal(saved.size,0);
});
test("dos reintentos conservan una sola carta y no aceptan contenido cambiado con el mismo ID", async () => {
  const {saved,store}=fixture();
  const first=await handle(request(),{store,env,now:1000});
  const second=await handle(request(),{store,env,now:2000});
  assert.deepEqual(first,second);assert.equal(saved.size,1);
  await assert.rejects(handle(request({message:"Otro mensaje"}),{store,env}),e=>e.status===409);
});
test("no permite GET, solicitudes cruzadas ni funcionar sin secreto", async () => {
  const {store}=fixture();
  await assert.rejects(handle({...request(),method:"GET"},{store,env}),e=>e.status===405);
  await assert.rejects(handle({...request(),headers:{"content-type":"application/json","sec-fetch-site":"cross-site"}},{store,env}),e=>e.status===403);
  await assert.rejects(handle(request(),{store,env:{}}),e=>e.status===503);
});
test("respeta límite por red compartida",async()=>{
  const {store}=fixture();
  const limitEnv={...env,ESFERA_RATE_LIMIT:"20"};
  for(let i=0;i<20;i++)await handle(request(),{store,env:limitEnv});
  await assert.rejects(handle(request(),{store,env:limitEnv}),e=>e.status===429);
});
