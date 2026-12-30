import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readGraduationStatus,readGrade,importSubjectGrade,canPrintSkl} from '../../src/lib/graduationImport.ts';
import {previewGraduation,prepareIssued} from '../../src/lib/integration/adapter.ts';
import {readPublicVerification,readLegacyAlias} from '../../src/lib/verification.ts';
test('status explicitly valid; never defaults to pass',()=>{
  assert.equal(readGraduationStatus(' lulus '),'LULUS');
  assert.equal(readGraduationStatus('', 'TIDAK LULUS'),'TIDAK LULUS');
  for(const bad of [undefined,'','BELUM','TIDAK','YA',0]) assert.throws(()=>readGraduationStatus(bad));
  assert.throws(()=>readGraduationStatus('salah','LULUS'));
});
test('missing score cannot become zero; actual zero and decimals are valid',()=>{
  assert.equal(readGrade('0'),0); assert.equal(readGrade('80,5'),80.5);
  assert.equal(readGrade('',75),75);
  for(const bad of ['',null,'75abc','-1','101','NaN',true,Infinity]) assert.throws(()=>readGrade(bad));
  assert.throws(()=>readGrade('garbage',70));
});
test('active semesters required; inactive existing values retained, no invented zero',()=>{
  const values={math_s7:80,math_s8:81,math_s9:82,math_s10:83,math_s11:84,math_us:90};
  const r=importSubjectGrade('math','7-11',k=>values[k]);
  assert.deepEqual(r,{rapor:{s7:80,s8:81,s9:82,s10:83,s11:84},us:90});
  assert.throws(()=>importSubjectGrade('math','7-12',k=>values[k]));
  assert.equal(importSubjectGrade('math','7-11',k=>values[k],{rapor:{s12:88},us:70}).rapor.s12,88);
});
const scope={version:1,requestId:'10000000-0000-0000-0000-000000000001',schoolNpsn:'00123456',termId:'20000000-0000-0000-0000-000000000001'};
const grant={source:'superapp',destination:'skl',schoolNpsn:scope.schoolNpsn,termId:scope.termId,operations:['skl.graduation']};
const mapping={schoolNpsn:scope.schoolNpsn,termId:scope.termId,ownerUid:'operator-test',decisionRef:'D-1',decisionNumber:'SK-1',decisionDate:'2026-06-01',semesterScheme:'7-11',subjects:[{subjectCode:'MTK',studentKey:'matematika'}]};
const student={localStudentId:'0001',nisn:'0000000001',fullName:'Siswa Contoh',birthPlace:'Bogor',birthDate:'2014-01-01',decisionRef:'D-1',decisionNumber:'SK-1',decisionDate:'2026-06-01',status:'TIDAK LULUS',approved:true,semesterScheme:'7-11',subjects:[{subjectCode:'MTK',semesterGrades:[7,8,9,10,11].map(semester=>({semester,score:80})),examScore:0}]};
const envelope={...scope,operation:'skl.graduation',rows:[student]};
test('graduation creates candidate draft with exact identity, status and mapped grades',()=>{
  const [candidate]=previewGraduation(envelope,grant,mapping);
  assert.equal(candidate.nisn,'0000000001'); assert.equal(candidate.nipd,'0001'); assert.equal(candidate.graduated,'TIDAK LULUS'); assert.equal(candidate.isDraft,true);
  assert.deepEqual(candidate.grades.matematika,{rapor:{s7:80,s8:80,s9:80,s10:80,s11:80},us:0});
});
test('reject ambiguity, wrong school/term, unapproved decision and subject mismatch',()=>{
  for(const m of [{...mapping,schoolNpsn:'12345678'},{...mapping,termId:scope.requestId},{...mapping,decisionRef:'D-2'},{...mapping,semesterScheme:'7-12'},{...mapping,subjects:[]},{...mapping,subjects:[{subjectCode:'MTK',studentKey:'__proto__'}]}]) assert.throws(()=>previewGraduation(envelope,grant,m));
  assert.throws(()=>previewGraduation(envelope,{...grant,source:'cbt'},mapping));
  assert.throws(()=>previewGraduation({...envelope,rows:[{...student,approved:false}]},grant,mapping));
});
test('receipt only from issued record bound to same decision, PDF hash from bytes',async()=>{
 const g={...grant,source:'skl',destination:'superapp',operations:['skl.issued']};
 const issued={ownerUid:mapping.ownerUid,decisionRef:'D-1',localStudentId:'0001',documentId:'DOC-1',documentNumber:'SKL-1',issuedDate:'2026-06-02',revision:1,state:'ISSUED'};
 const bytes=new TextEncoder().encode('%PDF-1.7\nsynthetic');
 const e=await prepareIssued(scope,g,mapping,issued,bytes);
 assert.equal(e.rows[0].sha256,Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join(''));
 assert.throws(()=>readPublicVerification({...e.rows[0],nisn:'0000000001'}));
 await assert.rejects(()=>prepareIssued(scope,g,mapping,{...issued,state:'DRAFT'},bytes));
 await assert.rejects(()=>prepareIssued(scope,g,mapping,{...issued,ownerUid:'other'},bytes));
});
test('public verification exact minimal records; aliases contain token only',()=>{
 const token='a'.repeat(64);
 const record={version:1,schoolNpsn:'00123456',kind:'SKL',issuedDate:'2026-06-02',state:'ACTIVE'};
 assert.deepEqual(readPublicVerification(record),record);
 assert.throws(()=>readPublicVerification({...record,grades:{}}));
 assert.throws(()=>readPublicVerification({...record,state:'REVOKED'}));
 assert.equal(readLegacyAlias({token}),token);
 assert.throws(()=>readLegacyAlias({token,nisn:'0000000001'}));
 assert.throws(()=>readLegacyAlias({token:'short'}));
});

test("draft and invalid status cannot print SKL",()=>{
 assert.equal(canPrintSkl({isDraft:true,graduated:"LULUS"}),false);
 assert.equal(canPrintSkl({graduated:"BELUM"}),false);
 assert.equal(canPrintSkl({isDraft:false,graduated:"TIDAK LULUS"}),true);
});
