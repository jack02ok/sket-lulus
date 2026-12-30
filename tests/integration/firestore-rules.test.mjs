import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,getDocs,collection} from 'firebase/firestore';

test('rules deny private reads and public writes/lists, allow only minimal active records',async()=>{
  // Never run this fixture against production. Firebase CLI uses a demo project.
  const host=process.env.FIRESTORE_EMULATOR_HOST;
  if(!host||!/^127\.0\.0\.1:\d+$/.test(host))throw new Error('Local Firestore emulator required.');
  const env=await initializeTestEnvironment({
    projectId:'demo-skl-integration',
    firestore:{host:'127.0.0.1',port:Number(host.split(':')[1]),rules:await readFile('firestore.rules','utf8')},
  });
  const token='a'.repeat(64), malformed='b'.repeat(64), revoked='c'.repeat(64);
  const record={version:1,schoolNpsn:'00123456',kind:'SKL',issuedDate:'2026-06-02',state:'ACTIVE'};
  try {
    await env.withSecurityRulesDisabled(async c=>{
      const db=c.firestore();
      await setDoc(doc(db,'users','owner','students','student'),{name:'Synthetic',nisn:'0000000001',grades:{a:80}});
      await setDoc(doc(db,'users','owner','settings','school'),{schoolName:'Synthetic',signatureUrl:'private'});
      await setDoc(doc(db,'users','owner','settings','graduation'),{academicYear:'2026'});
      await setDoc(doc(db,'publicSklVerification',token),record);
      await setDoc(doc(db,'publicSklVerification',malformed),{...record,nisn:'0000000001'});
      await setDoc(doc(db,'publicSklVerification',revoked),{...record,state:'REVOKED'});
      await setDoc(doc(db,'legacySklVerification','owner','students','student'),{token});
      await setDoc(doc(db,'legacySklVerification','owner','students','bad'),{token,grades:{}});
    });
    const anon=env.unauthenticatedContext().firestore();
    const owner=env.authenticatedContext('owner').firestore();
    const other=env.authenticatedContext('other').firestore();
    for(const db of [anon,other]){
      for(const path of [['students','student'],['settings','school'],['settings','graduation']]){
        await assertFails(getDoc(doc(db,'users','owner',...path)));
      }
      await assertFails(getDocs(collection(db,'users','owner','students')));
    }
    await assertSucceeds(getDoc(doc(owner,'users','owner','students','student')));
    await assertSucceeds(getDoc(doc(owner,'users','owner','settings','school')));
    await assertSucceeds(setDoc(doc(owner,'users','owner','students','student'),{name:'Synthetic update'}));
    for(const db of [anon,owner,other]){
      await assertSucceeds(getDoc(doc(db,'publicSklVerification',token)));
      await assertFails(getDoc(doc(db,'publicSklVerification',malformed)));
      await assertFails(getDoc(doc(db,'publicSklVerification',revoked)));
      await assertFails(getDocs(collection(db,'publicSklVerification')));
      await assertFails(setDoc(doc(db,'publicSklVerification',token),record));
      await assertSucceeds(getDoc(doc(db,'legacySklVerification','owner','students','student')));
      await assertFails(getDoc(doc(db,'legacySklVerification','owner','students','bad')));
      await assertFails(getDocs(collection(db,'legacySklVerification','owner','students')));
      await assertFails(setDoc(doc(db,'legacySklVerification','owner','students','student'),{token}));
    }
  } finally {await env.cleanup();}
});
