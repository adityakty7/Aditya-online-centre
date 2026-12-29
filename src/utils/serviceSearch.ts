import { searchPhrases } from '../data/serviceIntents';
import { normalizeServiceId } from './rules';

const aliases:Record<string,string[]>={
 'srv-bihar-character':['character','acharan','charitra','आचरण','चरित्र'],
 'srv-bihar-marriage':['vivah','विवाह प्रमाण पत्र','शादी का प्रमाण पत्र'],
 'srv-bihar-bhu-lagan':['lagan','bhulagan','rasid','लगान','भूलगान','रसीद'],
 'srv-bihar-jamabandi':['khata','khesra','खेसरा','जमाबंदी'],
 'srv-bihar-bhu-naksha':['bhunaksha','naksha','भूनक्शा','नक्शा'],
 'srv-bihar-bscc':['bscc','बीएससीसी','स्टूडेंट क्रेडिट कार्ड'],
 'srv-bihar-kyp-sha':['kyp','sha','केवाईपी','कुशल युवा'],
 'srv-bihar-farmer-id':['farmer','kisan','किसान','एग्रीस्टैक'],
 'srv-bihar-dbt-kisan':['farmer','kisan','किसान','dbt'],
 'srv-pm-kisan':['farmer','kisan','किसान','pmkisan'],
 'srv-passport-appointment':['passport','पासपोर्ट'],
 'srv-epfo-pf':['pf','epfo','uan','पीएफ','पीएफ निकासी'],
 'srv-udyam-msme':['udyam','udyog','msme','उद्यम'],
 'srv-e-shram':['eshram','ईश्रम','श्रमिक'],
 'srv-ayushman-pmjay':['pmjay','आयुष्मान'],
 'srv-digilocker-apaar':['apar','डिजीलॉकर','अपार'],
 'srv-aadhaar-pan-update':['aadhaar','adhar','aadhar','adhaar','aadharcard','aadhaarcard','aadhar card','aadhaar card','आधार','आधार कार्ड','aadhaar update','aadhaar pan link'],
 'srv-bihar-income-certificate':['income','income certificate','aay','ay','aay praman patra','ay praman patra','aay praman patr','आय','आय प्रमाणपत्र'],
 'srv-bihar-residence-certificate':['niwas','nivas','niwas praman patra','awasiy','awasiya','domicile','resident certificate','निवास','निवास प्रमाणपत्र','आवासीय प्रमाणपत्र'],
 'srv-bihar-caste-certificate':['jati','jaati','jati praman patra','caste certificate','जाति','जाति प्रमाणपत्र'],
 'srv-modern-resume':['resume','cv','रिज्यूमे','रिज़्यूमे','bio data job'],
 'srv-marriage-biodata':['bio data','biodata','shadi','शादी'],
 'srv-voter-registration-form6':['voter','voter id','votar','मतदाता','वोटर कार्ड'],
 'srv-pdf-resize-merge':['pdf','photo','signature','फोटो'],
 'srv-bihar-ration-new':['ration','ration card','rashan','राशन','राशन कार्ड'],
 'srv-pan-new-provider':['pan','pan card','pancard','पैन कार्ड','पैन'],
 'srv-scholarship-fresh-renewal':['scholarship','scholership','छात्रवृत्ति'],
 website:['website','web development','website development','वेबसाइट','website design'],
 app:['app','app development','mobile app','ऐप'],
 'birth-certificate':['birth','birth certificate','janam','जन्म प्रमाणपत्र'],
 'death-certificate':['death','death certificate','mrityu','मृत्यु प्रमाणपत्र']
};
export const cleanQuery=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim().replace(/प्रमाण पत्र/g,'प्रमाणपत्र');
// Only match complete curated requests, so common words like "ka" don't
// introduce unrelated results. Retain the existing ranking for partial queries.
const phrases = new Map<string, Set<string>>();
export function matchesIntent(id: string, normalized: string) {
 const key = normalizeServiceId(id);
 let values = phrases.get(key);
 if (!values) {
   values = new Set(searchPhrases(key).map(cleanQuery));
   phrases.set(key, values);
 }
 return values.has(normalized);
}
const words=(text:string,q:string)=>(' '+text+' ').includes(' '+q+' ');
// Allow one small typing error on longer Roman spellings, never on PAN/RC/IDs.
function near(a:string,b:string) {
 if(!/^[a-z]{5,}$/.test(a)||Math.abs(a.length-b.length)>1)return false;
 let edits=0;
 for(let i=0,j=0;i<a.length||j<b.length;){
   if(a[i]===b[j]){i++;j++;continue;}
   if(++edits>1)return false;
   if(a.length>=b.length)i++;
   if(a.length<=b.length)j++;
 }
 return true;
}
export function rankMatch(input:string,id:string,titles:string[],details:string[]=[],category='') {
 const q=cleanQuery(input);
 if(!q)return 1;
 const labels=titles.map(cleanQuery);
 const keys=(aliases[normalizeServiceId(id)]||[]).map(cleanQuery);
 if(labels.includes(q))return 100;
 if(matchesIntent(id,q))return 95;
 if(keys.includes(q))return 90;
 if(labels.some(t=>words(t,q))||keys.some(t=>words(t,q)))return 80;
 if(words(cleanQuery(category),q))return 65;
 if(q.length>=4&&labels.some(t=>t.split(' ').some(w=>w.startsWith(q))))return 55;
 if([...labels,...keys].some(t=>t.split(' ').some(w=>near(q,w))))return 45;
 const text=cleanQuery([...titles,...keys,...details].join(' '));
 return q.split(' ').every(w=>words(text,w))?20:0;
}
