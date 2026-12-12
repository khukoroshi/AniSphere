import { LoadingState } from "../../components/common/StateBlocks";
import Skeleton from "../../components/common/Skeleton";

export default function CharactersSkeleton({ count }) {
  return (
    <LoadingState label="Loading characters…">
      <div aria-hidden="true" className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: count }, (_, index) => (
          <Skeleton key={index} className="h-20" />
        ))}
      </div>
    </LoadingState>
  );
}
