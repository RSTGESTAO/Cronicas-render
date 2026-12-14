export const VERSION = 1;
export const angles = [['frente', 0], ['3/4 esquerdo', -38], ['3/4 direito', 38], ['perfil esquerdo', -85], ['perfil direito', 85]];
export const poses = [['repouso', 0], ['saudação', 9.5]];
export const checks = ['olhos livres','sem interseções ou furos','encaixe em movimento'];
export const cases = poses.flatMap(([pose,time]) => angles.map(([view,degrees]) => ({id:pose+' · '+view,view,degrees,pose,time})));
export const common = ['radix/qa/protocolo.mjs','radix/qa/review.html'];
export function dependencies(character) {return [...new Set([...character.sources,...common])].sort();}
export function reportOK(report, fingerprint) {
 return report?.version === VERSION &&
   report?.fingerprint === fingerprint &&
   report?.reviewer?.trim()?.length > 0 &&
   typeof report.approvedAt === 'string' && Number.isFinite(Date.parse(report.approvedAt)) &&
   cases.every(({id}) => report.views?.[id]?.passed === true &&
      checks.every(check => report.views[id].checks?.includes(check))) &&
   report.automatic?.status === 'pass';
}
