import {useEffect,useState} from "react";
import {Button} from "@/ui/button/button";
import {CopyButton} from "@/ui/copy-button/copy-button";
import {useWords} from "./i18n";
import {read} from "./project";
import type {Spec} from "./catalog";

export const privateUI=!!import.meta.env.VITE_HOME;
export async function account(action:string,data:unknown) {
 const res=await fetch("/api/nowhere-ui?action="+action,{method:"POST",credentials:"same-origin",redirect:"error",cache:"no-store",headers:{"content-type":"application/json","x-nowhere-ui":"1"},body:JSON.stringify(data)});
 if(!res.ok)throw Error(String(res.status));
 return res.json();
}
export function AccountPreview({spec}:{spec:Spec}){
 const {t}=useWords();
 const [id,setID]=useState("");
 const [status,setStatus]=useState("checking");
 useEffect(()=>{let live=true;account("session",{}).then(()=>{if(live)setStatus("ready")},e=>{if(live)setStatus(e.message)});return()=>{live=false}},[]);
 const link=new URL(location.href);link.search="";link.hash="private="+id;
 async function run(){
  setStatus("busy");
  try{
   const result=await account(id?"revoke":"save",id?{id}:{spec});
   setID(id?"":result.id);setStatus("ready");
  }catch(e){setStatus((e as Error).message)}
 }
 if(status==="checking"||status==="503")return null;
 return <section className="grid gap-3 rounded-xl border border-border p-4">
   <h3 className="font-semibold">{t("Private preview")}</h3>
   <p className="text-sm">{t("Only your account can open this snapshot for 24 hours. No CSV files. Maximum 24 KiB.")}</p>
   {status==="401"?<p>{t("Sign in to Nowhere Data first.")}</p>:<>
    {id&&<CopyButton text={link.href} label={t("Copy private link")}/>}
    <Button disabled={status==="busy"} onClick={run}>{id?t("Revoke preview"):t("Save private preview")}</Button>
    {!["ready","busy"].includes(status)&&<p role="alert">{t("Preview unavailable. Check your session or download the ZIP.")} ({status})</p>}
   </>}
 </section>
}
export async function openPrivate(id:string){
 const {spec}=await account("read",{id});
 const model=read(JSON.stringify(spec),{data:{}});
 if(!model.spec||!model.result)throw Error("Invalid preview");
 return {spec:model.spec,files:model.result.files};
}