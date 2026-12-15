import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6" role="status" aria-label="Loading products">
      <Skeleton className="mb-2 h-8 w-64 bg-[#E3E9DC]" />
      <Skeleton className="mb-6 h-4 w-40 bg-[#E3E9DC]" />
      <Skeleton className="mb-5 h-10 w-full rounded-full bg-[#E3E9DC]" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-hidden="true">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-xl border border-[#E2E8DF] bg-white">
            <Skeleton className="aspect-[3/4] w-full rounded-none bg-[#EEF2EA]" />
            <div className="space-y-2 p-4">
              <Skeleton className="h-3 w-1/3 bg-[#E3E9DC]" />
              <Skeleton className="h-4 w-3/4 bg-[#E3E9DC]" />
              <Skeleton className="h-4 w-1/2 bg-[#E3E9DC]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
