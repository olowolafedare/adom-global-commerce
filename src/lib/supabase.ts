import {createClient} from "@supabase/supabase-js";
export const supabase=createClient(
 import.meta.env.VITE_SUPABASE_URL||"https://ydhgxyklucrcqmivtvcu.supabase.co",
 import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY||import.meta.env.VITE_SUPABASE_ANON_KEY||"sb_publishable_SBS-hnI6lAOdi5UnRu2HA_GlvG0_av",
 {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:"pkce"}}
);
