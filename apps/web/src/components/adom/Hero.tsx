import { ArrowRight, Search, ShieldCheck, Truck } from "lucide-react";

export function Hero() {
  const goToCatalogue = () => {
    document.getElementById("catalogue-search")?.focus();
  };

  return (
    <section id="top" className="bg-[#050706] pb-2 pt-20 text-white sm:pt-24">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-8">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[21px] font-bold tracking-tight text-white">Adom</p>
            <p className="text-[11px] text-white/45">Marketplace</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-white/45 sm:inline">Shop everyday essentials</span>
            <span className="grid size-9 place-items-center rounded-full bg-white/10 text-emerald-300"><Truck className="size-[18px]" /></span>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2 rounded-full border border-white/10 bg-[#151917] p-1.5 pl-3">
          <Search className="size-4 shrink-0 text-white/45" />
          <input id="catalogue-search-top" aria-label="Search marketplace" placeholder="Search phones, cars, fashion and more"
            onFocus={() => document.getElementById("catalogue-search")?.focus()}
            onKeyDown={(event) => { if (event.key === "Enter") goToCatalogue(); }}
            className="h-10 min-w-0 flex-1 bg-transparent text-[13px] text-white outline-none placeholder:text-white/40" />
          <button type="button" onClick={goToCatalogue} className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-500 text-[#041008]"><ArrowRight className="size-4" /></button>
        </div>
        <div className="mt-3 flex items-center gap-4 text-[10.5px] text-white/45">
          <span className="inline-flex items-center gap-1"><ShieldCheck className="size-3 text-emerald-400" /> Shop confidently</span>
          <span className="inline-flex items-center gap-1"><Truck className="size-3 text-emerald-400" /> Delivery options</span>
        </div>
      </div>
    </section>
  );
}
