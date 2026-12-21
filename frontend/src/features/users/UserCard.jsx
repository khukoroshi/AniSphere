import { Link } from "react-router-dom";
import Avatar from "../../components/common/Avatar";
import Card from "../../components/common/Card";
import Skeleton from "../../components/common/Skeleton";
import { formatNumber } from "../../utils/formatNumber";

export default function UserCard({ user }) {
  const { username, displayName, avatarUrl, followersCount } = user;

  return (
    <Card
      as={Link}
      to={`/u/${encodeURIComponent(username)}`}
      className="flex h-full flex-col items-center gap-3 p-4 text-center lg:flex-row lg:text-left hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <Avatar src={avatarUrl} name={displayName} size="lg" decorative />
      <span className="w-full min-w-0 lg:w-auto">
        <span className="block truncate font-semibold">{displayName}</span>
        <span className="block truncate text-sm text-muted">@{username}</span>
        <span className="block text-sm text-muted">
          {formatNumber(followersCount)}{" "}
          {followersCount === 1 ? "follower" : "followers"}
        </span>
      </span>
    </Card>
  );
}

export function UserCardSkeleton() {
  return (
    <Card className="flex flex-col items-center gap-3 p-4 lg:flex-row">
      <Skeleton className="size-16 shrink-0 rounded-full" />
      <div className="flex w-full flex-1 flex-col items-center gap-2 lg:items-start">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-1/3" />
      </div>
    </Card>
  );
}
