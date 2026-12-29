export type PublicVerification={version:1;schoolNpsn:string;kind:'SKL';issuedDate:string;state:'ACTIVE'};
export const isVerificationToken=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const invalid=():never=>{throw new Error('Catatan verifikasi tidak tersedia.');};
function exact(v:unknown,keys:string[]):v is Record<string,unknown>{
  return !!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
}
export function readLegacyAlias(v:unknown):string{
  if(!exact(v,['token'])||!isVerificationToken(v.token))return invalid();
  return v.token;
}
export function readPublicVerification(v:unknown):PublicVerification{
  if(!exact(v,['version','schoolNpsn','kind','issuedDate','state'])||v.version!==1||v.kind!=='SKL'||v.state!=='ACTIVE'||
    typeof v.schoolNpsn!=='string'||!/^\d{8}$/.test(v.schoolNpsn)||typeof v.issuedDate!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v.issuedDate))return invalid();
  const date=new Date(v.issuedDate+'T00:00:00Z');
  if(!Number.isFinite(date.valueOf())||date.toISOString().slice(0,10)!==v.issuedDate)return invalid();
  return v as PublicVerification;
}
