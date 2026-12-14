import { spawnSync } from 'node:child_process';
const args=process.argv.slice(2), split=args.indexOf('--');
if(split<1||!args[split+1])throw Error('Uso: node radix/qa/render-oficial.mjs <id-do-personagem>... -- <programa> [argumentos]');
const gate=spawnSync(process.execPath,[new URL('./guard.mjs',import.meta.url).pathname,'check',...args.slice(0,split)],{stdio:'inherit'});
if(gate.status!==0){console.error('Render oficial bloqueado: existem personagens sem revisão aprovada. A prévia continua disponível.');process.exit(gate.status??3);}
const [program,...renderArgs]=args.slice(split+1);
const render=spawnSync(program,renderArgs,{stdio:'inherit'});
process.exit(render.status??3);
