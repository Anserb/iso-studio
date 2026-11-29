import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../deploy/support.mjs';
import { listReleases } from '../deploy/releases.mjs';

test('support rejects invalid requests before any external send', async()=>{
  let sends=0;
  const env={SUPPORT_LIMIT:{limit:async()=>({success:true})},SUPPORT_EMAIL:{send:async()=>{sends++;}}};
  const origin='https://linuxstudio.pvgaming.uk';
  const request=(data,headers={})=>new Request(origin+'/api/support',{method:'POST',headers:{Origin:origin,'Content-Type':'application/x-www-form-urlencoded',...headers},body:new URLSearchParams(data)});
  assert.equal((await worker.fetch(new Request(origin+'/api/support'),env)).status,405);
  assert.equal((await worker.fetch(request({topic:'Γενική ερώτηση',message:'test'},{Origin:'https://other.invalid'}),env)).status,403);
  assert.equal((await worker.fetch(request({topic:'invalid',message:'test'}),env)).status,400);
  assert.equal((await worker.fetch(request({topic:'Γενική ερώτηση',message:'x'.repeat(20000)}),env)).status,413);
  assert.equal((await worker.fetch(request({topic:'Γενική ερώτηση',message:'test',reply:'name@example.com\r\nBcc:other@example.com'}),env)).status,400);
  assert.equal((await worker.fetch(request({topic:'Γενική ερώτηση',message:'test'}),env)).status,503);
  env.SUPPORT_LIMIT.limit=async()=>({success:false});
  assert.equal((await worker.fetch(request({topic:'Γενική ερώτηση',message:'test'}),env)).status,429);
  assert.equal(sends,0);
});

test('release API handles an unavailable upstream and never publishes drafts', async()=>{
  const original=globalThis.fetch;
  try{
    globalThis.fetch=async()=>Response.json({unexpected:true});
    assert.equal((await listReleases(new Request('https://example.test/api/releases'))).status,503);
    globalThis.fetch=async()=>Response.json([{tag_name:'v1.0.0',name:'Stable',published_at:'2026-11-29T00:00:00Z'}, {tag_name:'v2.0.0',draft:true,published_at:'2026-11-29T01:00:00Z'}]);
    const response=await listReleases(new Request('https://example.test/api/releases'));
    const {releases}=await response.json();assert.equal(releases.length,1);assert.equal(releases[0].tag,'v1.0.0');
  }finally{globalThis.fetch=original;}
});
