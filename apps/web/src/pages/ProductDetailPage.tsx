import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, MapPin, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { useAdom } from "@/context/adom";
import { api } from "@/lib/api";
import { PRODUCT_CATALOGUE, type Product, formatNaira } from "@/lib/catalog";
import { AuthDialog } from "@/components/adom/AuthDialog";
import { CartDrawer } from "@/components/adom/CartDrawer";

export default function ProductDetailPage() {
  const { productId = "" } = useParams();
  const [product, setProduct] = useState<Product | null>(()=>PRODUCT_CATALOGUE.find(p=>p.id===productId) ?? null);
  const [loading,setLoading]=useState(true);
  const {addToCart,setCartOpen}=useAdom();
  useEffect(()=>{let alive=true;api.product(productId).then(p=>{if(alive)setProduct(p);}).catch(()=>{}).finally(()=>{if(alive)setLoading(false);});return()=>{alive=false;};},[productId]);
  if(!product) return <main className="min-h-screen bg-[#F7F8F2] px-4 py-10 text-center"><p className="text-sm text-slate-500">{loading?"Loading product…":"This listing is no longer available."}</p><Link to="/" className="mt-4 inline-flex text-sm font-semibold text-[#047857]">Return to marketplace</Link></main>;
  const image=product.image;
  return <main className="min-h-screen bg-[#F7F8F2] px-3 pb-12 pt-5 text-[#183B27] sm:px-6">
    <div className="mx-auto max-w-5xl"><Link to={`/category/${product.category}`} className="inline-flex items-center gap-2 text-sm font-semibold text-[#047857]"><ArrowLeft className="size-4"/> Back to listings</Link>
      <div className="mt-5 grid gap-6 md:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-[#DCE4D9] bg-white">{image?<img src={image} alt={product.name} className="aspect-square w-full object-cover"/>:<div className="grid aspect-square place-items-center bg-[#EEF2EA] text-sm text-slate-500">Seller photo not provided</div>}</div>
        <section className="rounded-2xl border border-[#DCE4D9] bg-white p-5 sm:p-6">
          <p className="text-xs font-bold uppercase tracking-widest text-[#64816D]">{product.category}</p><h1 className="mt-2 text-2xl font-bold leading-tight">{product.name}</h1>
          <p className="mt-3 text-2xl font-bold text-[#07552F]">{formatNaira(product.price)}</p><p className="mt-1 text-sm font-medium text-[#64816D]">{product.priceType==="negotiable"?"Negotiable":"Fixed price"}</p>
          <div className="mt-5 space-y-3 border-y border-slate-100 py-4 text-sm"><p className="flex items-center gap-2"><MapPin className="size-4 text-[#047857]"/> {product.location || "Location not provided"}</p><p className="flex items-center gap-2"><Truck className="size-4 text-[#047857]"/> {product.deliveryMode === "pickup" ? "Pickup only" : product.deliveryFee!=null ? `Delivery: ${formatNaira(product.deliveryFee)}` : "Delivery fee confirmed by seller"}</p>{product.deliveryMode === "pickup" ? <p className="font-semibold">Pickup only — no delivery fee</p> : product.deliveryFee != null ? <p className="font-semibold">Total with listed delivery: {formatNaira(product.price + product.deliveryFee)}</p> : <p className="text-slate-500">Delivery fee: confirm with seller</p>}<p className="flex items-center gap-2"><ShieldCheck className="size-4 text-[#047857]"/> Seller: {product.seller}</p><p>Condition: {product.condition || "Not specified"}</p><p>Ships to: {product.buyerScope === "both" ? "Local and international buyers" : product.buyerScope === "international" ? "International buyers" : "Local buyers"}</p></div>
          <p className="mt-4 text-sm leading-6 text-slate-600">{product.blurb}</p>{product.specs?.length>0&&<ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600">{product.specs.map(s=><li key={s}>{s}</li>)}</ul>}
          <div className="mt-6 grid gap-2 sm:grid-cols-2"><button onClick={()=>{addToCart(product);setCartOpen(true);}} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 text-sm font-bold text-white"><ShoppingBag className="size-4"/> Buy at listed price</button><button type="button" disabled className="h-12 rounded-xl border border-slate-200 px-4 text-sm font-bold text-slate-400 disabled:cursor-not-allowed">Offers coming soon</button></div>
          <p className="mt-3 text-xs leading-5 text-slate-500">This listing is marked {product.priceType === "negotiable" ? "negotiable" : "fixed price"}. Buyer–seller offers will be enabled when Adom messaging is connected.</p>
        </section>
      </div>
    </div><AuthDialog/><CartDrawer/>
  </main>;
}
