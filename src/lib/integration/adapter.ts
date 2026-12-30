// Server-side boundary only; never import in a browser route. A verified grant,
// trusted owner/decision mapping and authorized persisted issuance are required.
import {readIntegrationEnvelope,MAX_INTEGRATION_BYTES,type IntegrationEnvelope,type IntegrationGrant} from './protocol.ts';
import type {Student,SubjectGrade} from '../../types';
type Scope=Pick<IntegrationEnvelope,'version'|'requestId'|'schoolNpsn'|'termId'>;
type Mapping={
  schoolNpsn:string; termId:string; ownerUid:string; decisionRef:string; decisionNumber:string; decisionDate:string;
  semesterScheme:'7-11'|'7-12'|'9-12'; subjects:readonly {subjectCode:string;studentKey:string}[];
};
type Candidate=Pick<Student,'name'|'nisn'|'nipd'|'birthPlace'|'birthDate'|'graduated'|'isDraft'|'grades'>;
const fail=():never=>{throw new Error('Integrasi SKL tidak valid atau tidak diizinkan.');};
function check(scope:Scope,g:IntegrationGrant,m:Mapping,op:'skl.graduation'|'skl.issued'){
  if(!m?.ownerUid||m.schoolNpsn!==scope.schoolNpsn||m.termId!==scope.termId||!g||
    g.schoolNpsn!==scope.schoolNpsn||g.termId!==scope.termId||!g.operations?.includes(op)||
    g.source!==(op==='skl.graduation'?'superapp':'skl')||g.destination!==(op==='skl.graduation'?'skl':'superapp')) fail();
}
function bounded(v:unknown){if(new TextEncoder().encode(JSON.stringify(v)).length>MAX_INTEGRATION_BYTES)fail();}
export function previewGraduation(input:unknown,grant:IntegrationGrant,mapping:Mapping):Candidate[]{
  const e=readIntegrationEnvelope(input);if(e.operation!=='skl.graduation')return fail();
  bounded(e);check(e,grant,mapping,e.operation);
  const keys=new Set<string>(),codes=new Map<string,string>();
  for(const {subjectCode,studentKey} of mapping.subjects){
    if(!/^[A-Za-z0-9_]{1,80}$/.test(studentKey)||['__proto__','constructor','prototype'].includes(studentKey)||keys.has(studentKey)||codes.has(subjectCode))return fail();
    keys.add(studentKey);codes.set(subjectCode,studentKey);
  }
  if(!keys.size)return fail();
  return e.rows.map(row=>{
    if(row.decisionRef!==mapping.decisionRef||row.decisionNumber!==mapping.decisionNumber||row.decisionDate!==mapping.decisionDate||
      row.semesterScheme!==mapping.semesterScheme||row.subjects.length!==keys.size)return fail();
    const grades:Record<string,SubjectGrade>={};
    for(const subject of row.subjects){
      const key=codes.get(subject.subjectCode);if(!key)return fail();
      grades[key]={rapor:Object.fromEntries(subject.semesterGrades.map(g=>['s'+g.semester,g.score])) as SubjectGrade['rapor'],us:subject.examScore};
    }
    return {name:row.fullName,nisn:row.nisn,nipd:row.localStudentId,birthPlace:row.birthPlace,birthDate:row.birthDate,graduated:row.status,isDraft:true,grades:grades as Student['grades']};
  });
}
type Issuance={ownerUid:string;state:'ISSUED';decisionRef:string;localStudentId:string;documentId:string;documentNumber:string;issuedDate:string;revision:number};
/** Only use a trusted persisted issuance record and its exact immutable PDF. */
export async function prepareIssued(scope:Scope,grant:IntegrationGrant,mapping:Mapping,issued:Issuance,pdf:Uint8Array):Promise<IntegrationEnvelope>{
  check(scope,grant,mapping,'skl.issued');
  if(!issued||issued.state!=='ISSUED'||issued.ownerUid!==mapping.ownerUid||issued.decisionRef!==mapping.decisionRef||
     issued.issuedDate<mapping.decisionDate||!(pdf instanceof Uint8Array)||pdf.length<6||pdf.length>20*1024*1024||
     new TextDecoder().decode(pdf.slice(0,5))!=='%PDF-')return fail();
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(pdf))),x=>x.toString(16).padStart(2,'0')).join('');
  const e=readIntegrationEnvelope({...scope,operation:'skl.issued',rows:[{localStudentId:issued.localStudentId,decisionRef:issued.decisionRef,documentId:issued.documentId,documentNumber:issued.documentNumber,issuedDate:issued.issuedDate,revision:issued.revision,sha256:hash}]});
  bounded(e);return e;
}
