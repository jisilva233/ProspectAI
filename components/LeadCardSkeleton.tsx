export function LeadCardSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col animate-pulse">
      <div className="p-5 flex-grow space-y-3">
        <div className="flex justify-between items-start">
          <div className="h-5 bg-slate-200 rounded w-3/4" />
          <div className="h-6 w-16 bg-slate-200 rounded-full ml-3" />
        </div>
        <div className="space-y-2">
          <div className="h-4 bg-slate-100 rounded w-1/2" />
          <div className="h-4 bg-slate-100 rounded w-2/3" />
          <div className="h-4 bg-slate-100 rounded w-1/3" />
        </div>
        <div className="bg-slate-100 p-3 rounded-lg space-y-2">
          <div className="h-3 bg-slate-200 rounded w-full" />
          <div className="h-3 bg-slate-200 rounded w-5/6" />
          <div className="h-3 bg-slate-200 rounded w-4/6" />
        </div>
      </div>
      <div className="p-4 border-t border-slate-100 bg-slate-50/50">
        <div className="h-9 bg-slate-200 rounded-md w-full" />
      </div>
    </div>
  );
}
