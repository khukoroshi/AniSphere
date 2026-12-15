import { LoadingState } from "../../components/common/StateBlocks";
import Skeleton from "../../components/common/Skeleton";

// Same boxes as CharacterCard (portrait, name + role, one voice actor row),
// so the height matches the usual card (min-h-20).
function CharacterCardSkeleton() {
  return (
    <div className="flex min-h-20 overflow-hidden rounded-md border border-border bg-canvas">
      <Skeleton className="w-14 shrink-0 rounded-none" />
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-1 p-2">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/3" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col divide-y divide-border">
        <div className="flex min-h-12 flex-1">
          <div className="flex min-w-0 flex-1 flex-col items-end justify-between gap-1 p-2">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/3" />
          </div>
          <Skeleton className="w-10 shrink-0 rounded-none" />
        </div>
      </div>
    </div>
  );
}

export default function CharactersSkeleton({ count }) {
  return (
    <LoadingState label="Loading characters…">
      <div aria-hidden="true" className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: count }, (_, index) => (
          <CharacterCardSkeleton key={index} />
        ))}
      </div>
    </LoadingState>
  );
}
