import { Link } from "react-router-dom";

import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Skeleton from "../../components/common/Skeleton";
import { LINK_BUTTON_PRIMARY } from "../../components/common/linkButtonClasses";
import ProfileLayout from "./ProfileLayout";

// Same grid as the real page, so nothing jumps when data arrives.
export function ProfileSkeleton() {
  return (
    <ProfileLayout
      role="status"
      aria-busy="true"
      banner={<Skeleton className="size-full" />}
      avatar={
        <div className="size-30 overflow-hidden rounded-full sm:size-36 lg:size-56">
          <Skeleton className="size-full" />
        </div>
      }
      identity={
        <div className="space-y-3">
          <span className="sr-only">Loading profile…</span>
          <Skeleton className="h-7 w-2/3" />
          <Skeleton className="h-5 w-1/3" />
        </div>
      }
      actions={
        <div className="grid grid-cols-2 gap-2 sm:w-44 sm:grid-cols-1 lg:w-full">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
      }
      details={
        <div className="space-y-3">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      }
    >
      <Skeleton className="h-64 w-full" />
    </ProfileLayout>
  );
}

export function ProfilePrivatePanel() {
  return (
    <Card
      as="section"
      aria-labelledby="profile-private-heading"
      className="p-6"
    >
      <h2 id="profile-private-heading" className="text-lg font-semibold">
        This profile is private
      </h2>
      <p className="mt-2 text-sm text-muted">
        The anime list and statistics are only visible to the profile owner.
      </p>
    </Card>
  );
}

export function ProfileError({ error, onRetry }) {
  const isNotFound = error.status === 404 || error.status === 400;
  const isRateLimited = error.status === 429;
  const isNetworkError = error.status === null;

  let title = "Something went wrong";
  let message =
    error.message ?? "The profile can't be loaded right now. Try again later.";

  if (isNotFound) {
    title = "User not found";
    message = "Check the username in the address and try again.";
  } else if (isRateLimited) {
    title = "Too many requests";
    message = error.message ?? "Too many requests. Try again later.";
  } else if (isNetworkError) {
    title = "Can't connect";
    message = "Can't reach the server. Check your internet connection.";
  }

  return (
    <Card role="alert" className="p-8 text-center">
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-muted">{message}</p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        {isNotFound && (
          <Link to="/" className={LINK_BUTTON_PRIMARY}>
            Back to Home
          </Link>
        )}

        {!isNotFound && !isRateLimited && (
          <Button onClick={onRetry}>Retry</Button>
        )}
      </div>
    </Card>
  );
}
