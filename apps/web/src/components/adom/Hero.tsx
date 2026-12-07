import { ArrowRight, Search, ShieldCheck, Truck } from "lucide-react";

export function Hero() {
  const goToCatalogue = () => {
    document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" });
    window.setTimeout(() => document.getElementById("catalogue-search")?.focus(), 250);
  };

  return (
    <section id="top" className="bg-[#075B3C] text-white">
      <div className="mx-auto max-w-[1240px] px-5 pb-9 pt-28 sm:px-8 sm:pb-12 sm:pt-32">
        <div className="mx-auto max-w-[760px] text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/70">Adom Global Commerce</p>
          <h1 className="mt-3 font-display text-[clamp(2rem,5vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.035em]">Find what you need. Shop with confidence.</h1>
          <p className="mx-auto mt-3 max-w-[560px] text-[14px] leading-relaxed text-white/80 sm:text-[16px]">Discover products from sellers, shop stores and arrange delivery — all in one place.</p>
          <div className="mx-auto mt-6 flex max-w-[680px] items-center gap-2 rounded-xl bg-white p-2 text-slate-900 shadow-lg">
            <Search className="ml-2 size-5 shrink-0 text-slate-500" />
            <button type="button" onClick={goToCatalogue} className="h-11 min-w-0 flex-1 truncate text-left text-[14px] text-slate-500 sm:text-[15px]">Search products, categories and sellers</button>
            <button type="button" onClick={goToCatalogue} className="flex h-11 shrink-0 items-center gap-2 rounded-lg bg-[#047857] px-4 text-[13px] font-bold text-white transition hover:bg-[#065F46]">Search <ArrowRight className="size-4" /></button>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11.5px] text-white/80 sm:text-[12px]">
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-3.5 text-[#FDE047]" /> Secure shopping</span>
            <span className="inline-flex items-center gap-1.5"><Truck className="size-3.5 text-[#FDE047]" /> Delivery options</span>
          </div>
        </div>
      </div>
    </section>
  );
}
