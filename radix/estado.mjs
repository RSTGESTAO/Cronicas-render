// Shared public scene snapshot; a draft only becomes canonical when its JSON is reviewed and committed.
const name = s => typeof s==='string' && s.trim().length>0 && s.trim().length<=60;
const id = s => typeof s==='string' && /^[a-zA-Z0-9_-]{1,96}$/.test(s);
const coords = (x,z) => Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=220&&Math.abs(z)<=220;
export const types = {casa:'Casa',oficina:'Oficina',horta:'Horta',deposito:'Depósito'};
const dimensions = {church:[-70,-135,20,10],hall:[65,-135,30,10]};
const staticBoxes = [...Object.values(dimensions),...[[340,410],[370,450],[350,530],[400,580],[470,620],[550,600],[620,550],[630,460],[650,400],[480,320]].map(([x,z])=>[x-495,z-495,10,10])];
const validLocation = (x,z) => coords(x,z) && Math.hypot(x-55,z+45)>17 && !staticBoxes.some(([bx,bz,w,d])=>Math.abs(x-bx)<w/2+4.5&&Math.abs(z-bz)<d/2+4.5);
const overlaps = (a,b) => Math.abs(a.x-b.x)<9&&Math.abs(a.z-b.z)<9;
function validBuilding(b) {return !!b&&id(b.id)&&Object.hasOwn(types,b.type)&&name(b.name)&&validLocation(b.x,b.z);}
export function validateState(s) {
 if(!s||s.schema!==1||!Number.isSafeInteger(s.revision)||s.revision<0||!Array.isArray(s.buildings)||s.buildings.length>80||!Array.isArray(s.appliedComments)||s.appliedComments.length>4000||!s.npc||!coords(s.npc.x,s.npc.z)||Math.hypot(s.npc.x-55,s.npc.z+45)<4||!Number.isFinite(s.npc.rotation)) throw Error('Estado inválido.');
 if(s.buildings.some((b,i)=>!validBuilding(b)||s.buildings.slice(0,i).some(o=>o.id===b.id||overlaps(o,b)))||s.appliedComments.some(x=>!id(x))||new Set(s.appliedComments).size!==s.appliedComments.length) throw Error('Construção inválida, posição ocupada ou comentário duplicado no arquivo.');
 // Accept only the expected fields, never embedded scripts or arbitrary SVG.
 return {schema:1,revision:s.revision,npc:{x:s.npc.x,z:s.npc.z,rotation:s.npc.rotation},buildings:s.buildings.map(({id,type,name,x,z})=>({id,type,name:name.trim(),x,z})),appliedComments:[...s.appliedComments]};
}
export function editBuilding(s,b) {
 if(!validBuilding(b)||s.buildings.some(o=>o.id!==b.id&&overlaps(o,b))) throw Error('Escolha um ponto livre, longe da praça e das ruínas.');
 const {id,type,name,x,z}=b;return validateState({...s,revision:s.revision+1,buildings:[...s.buildings.filter(o=>o.id!==id),{id,type,name,x,z}]});
}
export function applyApprovedComment(s,e) {
 if(!e||e.status!=='aprovado'||!id(e.commentId)||e.action!=='construir') throw Error('A ação do comentário ainda não foi aprovada ou não é suportada.');
 if(s.appliedComments.includes(e.commentId)) return s;
 const base=editBuilding(s,{id:'c-'+e.commentId,name:e.name,type:e.type,x:e.x,z:e.z});
 return validateState({...base,appliedComments:[...s.appliedComments,e.commentId]});
}
