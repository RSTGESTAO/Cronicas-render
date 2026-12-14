import { createHash } from 'node:crypto';
import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cases, dependencies, reportOK } from './protocolo.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const cast=JSON.parse(readFileSync(resolve(root,'radix/qa/elenco.json'),'utf8'));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const getFile=id=>resolve(root,'radix/qa/aprovacoes',id+'.json');
const args=process.argv.slice(2);
const mode=args.shift();
if (!['plan','check','approve'].includes(mode)) throw Error('Uso: node radix/qa/guard.mjs plan|check <id-do-personagem>... ou approve <relatório.json>');
let input;
if(mode==='approve'){
 if(args.length!==1)throw Error('Informe exatamente um relatório gerado na revisão.');
 input=JSON.parse(readFileSync(args[0],'utf8'));
 args.splice(0,1,input.character);
}
if(!args.length||args.some(id=>!Object.hasOwn(cast,id)))throw Error('Informe os personagens do episódio; não é possível liberar elenco vazio ou desconhecido.');
let blocked=false;
for(const id of new Set(args)){
 const fingerprint=hash(dependencies(cast[id]).map(p=>p+' '+hash(readFileSync(resolve(root,p)))).join('\n'));
 const file=getFile(id);
 if(mode==='approve'){
  if(!reportOK(input,fingerprint))throw Error('Revisão incompleta, falha automática ou versão desatualizada.');
  mkdirSync(dirname(file),{recursive:true});
  writeFileSync(file,JSON.stringify(input,null,2)+'\n');
 }
 const approved=existsSync(file)&&reportOK(JSON.parse(readFileSync(file,'utf8')),fingerprint);
 if(!approved)blocked=true;
 console.log(JSON.stringify({id,character:cast[id].name,fingerprint,status:approved?'aprovado':'revisão necessária',...(mode==='plan'&&!approved?{views:cases}:{})}));
}
if(mode==='check'&&blocked)process.exitCode=2;
