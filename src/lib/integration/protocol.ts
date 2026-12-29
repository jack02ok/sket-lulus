// API v1 contract and transport-independent dry-run receiver. No route or secrets
// are configured by this module. The host must supply a verified service grant,
// DB-backed tenant/term mapping, authorization and lifecycle controls.
export const MAX_INTEGRATION_BYTES=1024*1024
export const MAX_INTEGRATION_ROWS=1000
export type IntegrationApp='superapp'|'cbt'|'skl'
export type IntegrationOperation='cbt.roster'|'cbt.results'|'skl.graduation'|'skl.issued'
interface Scope {version:1;requestId:string;schoolNpsn:string;termId:string}
export interface RosterRow {localStudentId:string;fullName:string;classCode:string}
export interface ResultRow {localStudentId:string;eventId:string;attemptId:string;score:number;totalPoints:number;maxPoints:number;final:true;released:true}
type SemesterScheme='7-11'|'7-12'|'9-12'
interface SubjectGrade {subjectCode:string;semesterGrades:{semester:number;score:number}[];examScore:number}
export interface GraduationRow {localStudentId:string;nisn:string;fullName:string;birthPlace:string;birthDate:string;decisionRef:string;decisionNumber:string;decisionDate:string;status:'LULUS'|'TIDAK LULUS';approved:true;semesterScheme:SemesterScheme;subjects:SubjectGrade[]}
export interface IssuedRow {localStudentId:string;decisionRef:string;documentId:string;documentNumber:string;issuedDate:string;revision:number;sha256:string}
export type IntegrationEnvelope=Scope&(
  {operation:'cbt.roster';rows:RosterRow[]}|
  {operation:'cbt.results';rows:ResultRow[]}|
  {operation:'skl.graduation';rows:GraduationRow[]}|
  {operation:'skl.issued';rows:IssuedRow[]}
)
export interface IntegrationGrant {
  source:IntegrationApp
  destination:IntegrationApp
  schoolNpsn:string
  termId:string
  operations:readonly IntegrationOperation[]
}
const directions:Record<IntegrationOperation,readonly [IntegrationApp,IntegrationApp]>={
  'cbt.roster':['superapp','cbt'],'cbt.results':['cbt','superapp'],
  'skl.graduation':['superapp','skl'],'skl.issued':['skl','superapp']
}
const schemes:Record<SemesterScheme,readonly number[]>={'7-11':[7,8,9,10,11],'7-12':[7,8,9,10,11,12],'9-12':[9,10,11,12]}
const fail=():never=>{throw new Error('Kontrak integrasi tidak valid.')}
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
const exact=(v:Record<string,unknown>,fields:readonly string[])=>Object.keys(v).length===fields.length&&fields.every(k=>Object.hasOwn(v,k))
const pattern=(v:unknown,re:RegExp):v is string=>typeof v==='string'&&v===v.trim()&&re.test(v)
const uuid=(v:unknown)=>pattern(v,/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)
const safeText=(v:unknown,max:number,min=1):v is string=>typeof v==='string'&&v.length>=min&&v.length<=max&&v===v.trim()&&
  !/^[\s\uFEFF]*[=+@-]/u.test(v)&&!Array.from(v).some(c=>{const n=c.charCodeAt(0);return n<32||n===127})
const identifier=(v:unknown,max=128)=>safeText(v,max)
const date=(v:unknown)=>{
  if(!pattern(v,/^(19|20|21)\d{2}-\d{2}-\d{2}$/))return false
  const d=new Date(v+'T00:00:00Z')
  return Number.isFinite(d.valueOf())&&d.toISOString().slice(0,10)===v
}
const score=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100
const point=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1000000
function unique(seen:Set<string>,key:string){if(seen.has(key))fail();seen.add(key)}
function readRoster(row:Record<string,unknown>){
  if(!exact(row,['localStudentId','fullName','classCode'])||!safeText(row.fullName,160,3)||!identifier(row.classCode,40))fail()
}
function readResult(row:Record<string,unknown>,attempts:Set<string>,events:Set<string>){
  if(!exact(row,['localStudentId','eventId','attemptId','score','totalPoints','maxPoints','final','released'])||
     !identifier(row.eventId)||!identifier(row.attemptId)||!score(row.score)||!point(row.totalPoints)||!point(row.maxPoints)||
     row.maxPoints===0||row.totalPoints>row.maxPoints||row.final!==true||row.released!==true)return fail()
  const expected=Math.round(row.totalPoints/row.maxPoints*10000)/100
  if(Math.abs(row.score-expected)>0.000001)fail()
  unique(attempts,row.attemptId as string)
  unique(events,JSON.stringify([row.localStudentId,row.eventId]))
}
function readGraduation(row:Record<string,unknown>,identities:Set<string>){
  if(!exact(row,['localStudentId','nisn','fullName','birthPlace','birthDate','decisionRef','decisionNumber','decisionDate','status','approved','semesterScheme','subjects'])||
     !pattern(row.nisn,/^\d{10}$/)||!safeText(row.fullName,160,3)||!safeText(row.birthPlace,120)||!date(row.birthDate)||
     !identifier(row.decisionRef)||!identifier(row.decisionNumber)||!date(row.decisionDate)||
     typeof row.status!=='string'||!['LULUS','TIDAK LULUS'].includes(row.status)||row.approved!==true||
     typeof row.semesterScheme!=='string'||!Object.hasOwn(schemes,row.semesterScheme)||
     !Array.isArray(row.subjects)||row.subjects.length<1||row.subjects.length>32)return fail()
  if(String(row.birthDate)>=String(row.decisionDate))fail()
  unique(identities,row.nisn)
  const semesters=schemes[row.semesterScheme as SemesterScheme],subjects=new Set<string>()
  for(const subject of row.subjects as unknown[]){
    if(!record(subject)||!exact(subject,['subjectCode','semesterGrades','examScore'])||
       !safeText(subject.subjectCode,80)||!score(subject.examScore)||!Array.isArray(subject.semesterGrades)||subject.semesterGrades.length!==semesters.length)return fail()
    unique(subjects,subject.subjectCode)
    const remaining=new Set(semesters)
    for(const grade of subject.semesterGrades as unknown[]){
      if(!record(grade)||!exact(grade,['semester','score'])||typeof grade.semester!=='number'||!remaining.delete(grade.semester)||!score(grade.score))fail()
    }
    if(remaining.size)fail()
  }
}
function readIssued(row:Record<string,unknown>,documents:Set<string>,numbers:Set<string>){
  if(!exact(row,['localStudentId','decisionRef','documentId','documentNumber','issuedDate','revision','sha256'])||
     !identifier(row.decisionRef)||!identifier(row.documentId)||!identifier(row.documentNumber)||!date(row.issuedDate)||
     typeof row.revision!=='number'||!Number.isInteger(row.revision)||row.revision<1||row.revision>1000000||!pattern(row.sha256,/^[0-9a-f]{64}$/))return fail()
  unique(documents,row.documentId as string)
  unique(numbers,row.documentNumber as string)
}
/** Shape and intra-batch validation only. Not a DB lookup or authorization. */
export function readIntegrationEnvelope(value:unknown):IntegrationEnvelope{
  if(!record(value)||!exact(value,['version','requestId','schoolNpsn','termId','operation','rows'])||
     value.version!==1||!uuid(value.requestId)||!pattern(value.schoolNpsn,/^\d{8}$/)||!uuid(value.termId)||
     typeof value.operation!=='string'||!Object.hasOwn(directions,value.operation)||
     !Array.isArray(value.rows)||value.rows.length<1||value.rows.length>MAX_INTEGRATION_ROWS)return fail()
  const students=new Set<string>(),second=new Set<string>(),third=new Set<string>()
  for(const row of value.rows as unknown[]){
    if(!record(row)||!safeText(row.localStudentId,40))return fail()
    // One event per student may be sent; multiple events for same student are
    // distinct, while retries/ambiguous attempts for an event are rejected.
    if(value.operation!=='cbt.results')unique(students,row.localStudentId)
    switch(value.operation){
      case 'cbt.roster':readRoster(row);break
      case 'cbt.results':readResult(row,second,third);break
      case 'skl.graduation':readGraduation(row,second);break
      case 'skl.issued':readIssued(row,second,third);break
      default:return fail()
    }
  }
  return value as unknown as IntegrationEnvelope
}

type VerifyGrant=(request:Request)=>Promise<IntegrationGrant|null>
const jsonResponse=(status:number,data:object)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
const reject=(status:number,code:string)=>jsonResponse(status,{error:code})
class TooLarge extends Error{}
async function readLimited(request:Request){
  const length=request.headers.get('content-length')
  if(length!==null){
    if(!/^\d+$/.test(length))fail()
    if(Number(length)>MAX_INTEGRATION_BYTES)throw new TooLarge()
  }
  const reader=request.body?.getReader()
  if(!reader)fail()
  const decoder=new TextDecoder('utf-8',{fatal:true})
  let text='',size=0
  try{
    while(true){
      const {value,done}=await reader!.read()
      if(done)break
      size+=value.byteLength
      if(size>MAX_INTEGRATION_BYTES){void reader!.cancel().catch(()=>{});throw new TooLarge()}
      text+=decoder.decode(value,{stream:true})
    }
    return JSON.parse(text+decoder.decode()) as unknown
  }finally{reader!.releaseLock()}
}
/**
 * Request/Response dry-run handler; not deployed. verifyGrant must authenticate
 * a live short-lived service credential AND obtain the allowed operation/school/
 * term from a server-side mapping, never from the request body. No writes,
 * durable receipt, data access, credential issuance, or production activation.
 */
export async function previewIntegrationRequest(request:Request,verifyGrant:VerifyGrant):Promise<Response>{
  if(request.method!=='POST')return reject(405,'METHOD_NOT_ALLOWED')
  let grant:IntegrationGrant|null
  try{grant=await verifyGrant(request)}catch{return reject(503,'AUTH_UNAVAILABLE')}
  if(!grant)return reject(401,'UNAUTHENTICATED')
  if(request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase()!=='application/json')return reject(415,'UNSUPPORTED_MEDIA_TYPE')
  let envelope:IntegrationEnvelope
  try{envelope=readIntegrationEnvelope(await readLimited(request))}
  catch(err){return err instanceof TooLarge?reject(413,'PAYLOAD_TOO_LARGE'):reject(400,'INVALID_CONTRACT')}
  const [source,destination]=directions[envelope.operation]
  if(grant.source!==source||grant.destination!==destination||grant.schoolNpsn!==envelope.schoolNpsn||
     grant.termId!==envelope.termId||!Array.isArray(grant.operations)||!grant.operations.includes(envelope.operation))return reject(403,'SCOPE_DENIED')
  return jsonResponse(200,{version:1,requestId:envelope.requestId,operation:envelope.operation,total:envelope.rows.length,status:'schema_validated',persisted:false})
}
