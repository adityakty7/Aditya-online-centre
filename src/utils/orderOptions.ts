import type {ServiceCustomField, OrderStatus, PaymentStatus} from '../types';
import type {StructuredDocRequirement} from './rules';

export const choices: Record<string,[string,string,string][]>={
  'srv-aadhaar-pan-update':[
    ['address','Aadhaar address help','आधार पता सुधार सहायता'],
    ['pan','PAN correction help','पैन सुधार सहायता'],
    ['status','Status guidance','स्थिति देखने में सहायता'],
  ],
  'srv-pan-correction-reprint':[['correction','PAN correction','पैन सुधार'],['reprint','Reprint','दोबारा प्रिंट']],
  'srv-scholarship-correction-status':[['status','Status guidance','स्थिति देखने में सहायता'],['correction','Correction','सुधार']],
  'srv-scholarship-admission':[['scholarship','Scholarship','छात्रवृत्ति'],['admission','Admission','प्रवेश']],
};
export function fieldsFor(id:string,task:string,fields:ServiceCustomField[]){
  if(id==='srv-aadhaar-pan-update'||id==='srv-pan-correction-reprint'){
    if(task!=='correction' && task!=='pan')return [];
    return [{id:'correctionType',type:'select' as const,labelEn:'Which item needs correction?',labelHi:'किसमें सुधार चाहिए?',options:['Name / नाम','Date of birth / जन्म तिथि','Other / अन्य'],required:true}];
  }
  if(id==='srv-scholarship-correction-status')return fields.filter(f=>f.id==='scheme_and_academic_year_1'||(task==='correction'&&f.id==='pending_step_or_correction_3'));
  return fields;
}
export function filesFor(task:string,docs:StructuredDocRequirement[]){
  if(['status','reprint','pan'].includes(task))return [];
  if(task==='admission')return docs.filter(d=>['doc-10th-marksheet','doc-residence-cert','doc-caste-cert'].includes(d.docId));
  return docs;
}
export function needsVerification(status:OrderStatus,price:number,payment:PaymentStatus){
  return price>0 && payment!=='Verified' && ['In Progress','Completed','Delivered'].includes(status);
}
export {allowReuse,stopReuse,hasPermission} from '../../api/_retention.js';
