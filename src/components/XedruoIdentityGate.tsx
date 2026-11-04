import React,{useEffect,useState} from "react";
import type {User} from "@supabase/supabase-js";
import {supabase} from "@/lib/supabase";

type Country={country_code:string;calling_code:string};
const regionNames=new Intl.DisplayNames(["en"],{type:"region"});
const countryName=(code:string)=>regionNames.of(String(code||"").trim().toUpperCase())||String(code||"").trim().toUpperCase();
const countryFlag=(code:string)=>[...String(code||"").trim().toUpperCase()].map(ch=>String.fromCodePoint(127397+ch.charCodeAt(0))).join("");
export default function XedruoIdentityGate(){
 const [user,setUser]=useState<User|null>(null),[identity,setIdentity]=useState<{xedruo_id:string;country_code:string;phone_e164:string|null}|null>(null),[countries,setCountries]=useState<Country[]>([]);
 const [country,setCountry]=useState(""),[countrySearch,setCountrySearch]=useState(""),[phone,setPhone]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false),[ready,setReady]=useState(false),[loading,setLoading]=useState(true);
 async function load(){
  setLoading(true);setError("");
  try{
   const {data:{user:current},error:userError}=await supabase.auth.getUser();if(userError)throw userError;
   setUser(current||null);if(!current){setReady(false);setIdentity(null);return;}
   const [{data:existing,error:identityError},{data:rows,error:countryError}]=await Promise.all([
    supabase.from("xedruo_identity").select("xedruo_id,country_code,phone_e164").eq("user_id",current.id).maybeSingle(),
    supabase.from("xedruo_country_calling_codes").select("country_code,calling_code").order("country_code")
   ]);
   if(identityError)throw identityError;if(countryError)throw countryError;
   setIdentity(existing||null);setCountries(rows||[]);
   const code=String(existing?.country_code||"").trim();if(code)setCountry(code);
   const dial=String((rows||[]).find(x=>x.country_code.trim()===code)?.calling_code||"").trim();
   const stored=String(existing?.phone_e164||"");setPhone(dial&&stored.startsWith(dial)?stored.slice(dial.length):stored);
   if(existing?.xedruo_id&&existing?.phone_e164){
    const {error:profileError}=await supabase.rpc("ensure_xedruo_company_profile",{p_company_slug:"adom-global-commerce",p_display_name:current.user_metadata?.full_name||current.user_metadata?.name||current.email||null});
    if(profileError)throw profileError;setReady(true);
   }else setReady(false);
  }catch(e:unknown){setError(e instanceof Error?e.message:"Could not check your Xedruo identity.");}
  finally{setLoading(false);}
 }
 useEffect(()=>{void load();const {data:listener}=supabase.auth.onAuthStateChange(()=>{void load();});return()=>listener.subscription.unsubscribe();},[]);
 const filteredCountries=countries.filter(c=>{const q=countrySearch.trim().toLowerCase();return !q||countryName(c.country_code).toLowerCase().includes(q)||c.country_code.toLowerCase().includes(q)||c.calling_code.includes(q);}).sort((a,b)=>countryName(a.country_code).localeCompare(countryName(b.country_code)));
 const selectedCountry=countries.find(c=>c.country_code.trim()===country);
 const selectedCallingCode=String(selectedCountry?.calling_code||"").trim();
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();setBusy(true);setError("");
  try{
   const selected=identity?.country_code?String(identity.country_code).trim():country;
   const row=countries.find(x=>x.country_code.trim()===selected);if(!row)throw new Error("Select your issuing country.");
   let digits=phone.replace(/\D/g,"");const dialDigits=row.calling_code.replace(/\D/g,"");if(dialDigits&&digits.startsWith(dialDigits))digits=digits.slice(dialDigits.length);digits=digits.replace(/^0/,"");
   const e164=row.calling_code+digits;if(!/^\+[1-9]\d{7,14}$/.test(e164))throw new Error("Enter a valid phone number for the selected country.");
   if(!identity?.xedruo_id){const {error}=await supabase.rpc("ensure_xedruo_identity",{p_country_code:selected});if(error)throw error;}
   const {error:phoneError}=await supabase.rpc("set_xedruo_identity_phone",{p_country_code:selected,p_phone_e164:e164});if(phoneError)throw phoneError;
   const {error:profileError}=await supabase.rpc("ensure_xedruo_company_profile",{p_company_slug:"adom-global-commerce",p_display_name:user?.user_metadata?.full_name||user?.user_metadata?.name||user?.email||null});if(profileError)throw profileError;
   setReady(true);
  }catch(e:unknown){setError(e instanceof Error?e.message:"Could not save your Xedruo identity.");}
  finally{setBusy(false);}
 }
 if(loading||!user||ready)return null;
 const google=(user.identities||[]).some(x=>x.provider==="google");
 if(!google)return <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/90 p-5 text-white"><section className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-7"><h2 className="text-2xl font-black">Connect your Google account</h2><p className="mt-2 text-sm text-slate-300">Link Google to this existing Adom account so your Xedruo identity stays attached to the same user.</p>{error&&<p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}<button disabled={busy} className="mt-5 rounded-xl bg-emerald-600 px-5 py-3 font-bold disabled:opacity-60" onClick={async()=>{setBusy(true);setError("");try{const {error}=await supabase.auth.linkIdentity({provider:"google",options:{redirectTo:window.location.href,queryParams:{prompt:"select_account"}}});if(error)throw error;}catch(e){setError(e instanceof Error?e.message:"Google account connection failed.");setBusy(false);}}}>{busy?"Connecting…":"Connect Google"}</button></section></div>;
 return <div className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-slate-950/90 p-5"><section className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-7 text-white"><p className="text-xs font-bold uppercase tracking-[.2em] text-emerald-300">Unified Xedruo identity</p><h2 className="mt-3 text-2xl font-black">Complete your Xedruo ID</h2><p className="mt-2 text-sm text-slate-300">Choose your issuing country and add your phone number to activate Adom. Your ID is shared across Xedruo companies.</p>{identity?.xedruo_id&&<div className="mt-4 rounded-xl bg-slate-800 p-4"><small className="text-slate-400">Your Xedruo ID</small><div className="mt-1 text-xl font-bold">{identity.xedruo_id}</div></div>}{error&&<p role="alert" className="mt-4 rounded-lg bg-red-950 p-3 text-sm text-red-200">{error}</p>}<form onSubmit={submit} className="mt-5 space-y-4"><label className="block text-sm font-semibold">Country selection<input type="search" value={countrySearch} onChange={e=>setCountrySearch(e.target.value)} placeholder="Search country…" disabled={Boolean(identity?.country_code)} className="mt-2 w-full rounded-xl border border-slate-600 bg-slate-800 px-3 py-3"/><select required disabled={Boolean(identity?.country_code)} value={country} onChange={e=>setCountry(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-600 bg-slate-800 px-3 py-3"><option value="">Select country</option>{filteredCountries.map(c=><option key={c.country_code} value={c.country_code.trim()}>{countryFlag(c.country_code)} {countryName(c.country_code)}</option>)}</select></label><label className="block text-sm font-semibold">Country calling code<input readOnly value={selectedCallingCode} placeholder="Selected automatically" className="mt-2 w-full rounded-xl border border-slate-600 bg-slate-800 px-3 py-3"/></label><label className="block text-sm font-semibold">Phone number<input required type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={e=>setPhone(e.target.value.replace(/[^0-9\s()-]/g,""))} placeholder="Enter your phone number" className="mt-2 w-full rounded-xl border border-slate-600 bg-slate-800 px-3 py-3"/></label><p className="text-xs text-slate-400">Country calling code is added automatically. No SMS verification is required. Your phone number is saved as unverified contact information.</p><button disabled={busy||!countries.length} className="w-full rounded-xl bg-emerald-600 px-5 py-3 font-bold disabled:opacity-60">{busy?"Saving…":"Save and continue"}</button></form></section></div>;
}
