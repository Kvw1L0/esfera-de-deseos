"use strict";
const fs=require("node:fs");
const input=JSON.parse(fs.readFileSync("database.compat.rules.json","utf8"));
const ingest=process.env.ESFERA_INGEST_UID,santa=process.env.ESFERA_SANTA_UID;
if(!/^[A-Za-z0-9_-]{20,128}$/.test(ingest||"")||!/^[A-Za-z0-9_-]{20,128}$/.test(santa||"")||ingest===santa)throw Error("Provide distinct technical account UIDs");
const bind=v=>typeof v==="string"?v.replaceAll("root.child('esfera_roles').child(auth.uid).val() === 'ingest'", "auth.uid === '"+ingest+"'").replaceAll("root.child('esfera_roles').child(auth.uid).val() === 'santa'", "auth.uid === '"+santa+"'"):v&&typeof v==="object"?(Array.isArray(v)?v.map(bind):Object.fromEntries(Object.entries(v).map(([k,x])=>[k,bind(x)]))):v;
console.log(JSON.stringify(bind(input),null,2));
