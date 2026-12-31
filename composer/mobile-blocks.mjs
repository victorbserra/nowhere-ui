import { z } from "zod";

const text=z.string().trim().min(1).max(500);
const id=z.string().regex(/^[a-z][a-z0-9_-]{0,47}$/);
const parts=(names,shape)=>names.map(type=>z.strictObject({type:z.literal(type),...shape}));
const pairs=z.array(z.strictObject({label:text,text})).min(1).max(12);
export const extraBlocks=[
  ...parts(["alert","card","metric","empty-state","message","banner","page-header"],{label:text,text}),
  ...parts(["badge","quote","code-block","kbd"],{text}),
  ...parts(["list"],{items:z.array(text).min(1).max(24)}),
  ...parts(["description-list","accordion","faq","timeline","stats"],{items:pairs}),
  ...parts(["checkbox","number-input"],{id,label:text}),
  ...parts(["radio-group","rating"],{id,label:text,options:z.array(text).min(2).max(8).refine(a=>new Set(a).size===a.length,"Use distinct options")}),
  ...parts(["spinner"],{label:text})
];
export const choice=b=>["radio-group","rating"].includes(b.type);
export function initialValue(b){
  if(["checkbox","switch"].includes(b.type))return "false";
  if(["textarea","input","number-input"].includes(b.type)||choice(b))return "";
}
export function rows(b){
  if(b.type==="list")return b.items.map(text=>({text:"• "+text}));
  if(b.type==="timeline")return b.items.map((v,i)=>({...v,label:(i+1)+". "+v.label}));
  if(["stats","description-list","accordion","faq"].includes(b.type))return b.items;
  if(["alert","card","metric","empty-state","message","banner","page-header","badge","quote","code-block","kbd"].includes(b.type))return [b];
}
export const mono=b=>["code-block","kbd"].includes(b.type);
export const expandable=b=>["accordion","faq"].includes(b.type);
