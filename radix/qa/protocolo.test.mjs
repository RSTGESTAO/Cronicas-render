import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,copyFileSync,writeFileSync,rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {cases,checks,reportOK,VERSION,dependencies} from './protocolo.mjs';
const fingerprint='rev-a';
const approval=fingerprint=>({version:VERSION,character:'morador-radix',fingerprint,approvedAt:'2026-12-14T00:00:00Z',reviewer:'Teste',automatic:{status:'pass'},views:Object.fromEntries(cases.map(({id})=>[id,{passed:true,checks:[...checks]}]))});
test('aceita a revisão completa somente da exata versão',()=>{
 const approved=approval(fingerprint);
 assert.equal(cases.length,10);assert.ok(reportOK(approved,fingerprint));assert.equal(reportOK(approved,'rev-b'),false);
 const partial=structuredClone(approved);delete partial.views[cases[0].id];assert.equal(reportOK(partial,fingerprint),false);
 const failure=structuredClone(approved);failure.automatic.status='fail';assert.equal(reportOK(failure,fingerprint),false);
});
test('adicionar outro personagem ao elenco não invalida os demais',()=>{
 assert.equal(dependencies({sources:['foo.glb']}).includes('radix/qa/elenco.json'),false);
});
test('gate bloqueia primeiro, libera revisão aprovada e volta a bloquear quando a malha muda',()=>{
 const here=fileURLToPath(new URL('./',import.meta.url));
 const root=mkdtempSync(join(here,'.qa-teste-'));
 try{
  const qa=join(root,'radix','qa');mkdirSync(qa,{recursive:true});
  for(const f of ['guard.mjs','protocolo.mjs','render-oficial.mjs','review.html'])copyFileSync(join(here,f),join(qa,f));
  const asset=join(root,'rig.glb'), report=join(root,'relatorio.json'), id='morador-radix';
  writeFileSync(asset,'versão 1');writeFileSync(join(qa,'elenco.json'),JSON.stringify({[id]:{name:'Morador',sources:['rig.glb']},extra:{name:'Extra',sources:['extra.glb']}}));writeFileSync(join(root,'extra.glb'),'outro');
  const call=(f,...args)=>spawnSync(process.execPath,[join(qa,f),...args],{encoding:'utf8'});
  const official=()=>call('render-oficial.mjs',id,'--',process.execPath,'-e','console.log("RENDER RODOU")');
  const plan=JSON.parse(call('guard.mjs','plan',id).stdout.trim());
  assert.equal(official().status,2);assert.ok(!official().stdout.includes('RENDER RODOU'));
  writeFileSync(report,JSON.stringify(approval(plan.fingerprint)));
  assert.equal(call('guard.mjs','approve',report).status,0);
  assert.ok(official().stdout.includes('RENDER RODOU'));
  const multi=call('guard.mjs','check',id,'extra');
  assert.equal(multi.status,2);assert.match(multi.stdout,/"status":"aprovado"/);
  writeFileSync(asset,'versão 2');
  assert.equal(official().status,2);assert.ok(!official().stdout.includes('RENDER RODOU'));
 }finally{rmSync(root,{recursive:true,force:true});}
});
