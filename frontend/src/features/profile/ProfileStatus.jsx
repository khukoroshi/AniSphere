import { Link } from "react-router-dom";

// import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Skeleton from "../../components/common/Skeleton";
import { LINK_BUTTON_PRIMARY } from "../../components/common/linkButtonClasses";
import ProfileLayout from "./ProfileLayout";
import { ErrorState, LoadingState } from "../../components/common/StateBlocks";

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

// Same outer box as ProfileEditForm, so nothing jumps when data arrives.
export function ProfileEditSkeleton() {
  return (
    <LoadingState
      label="Loading profile…"
      className="mx-auto max-w-2xl space-y-6 rounded-md border border-border bg-subtle p-6"
    >
      <Skeleton className="h-8 w-40" />

      <div className="space-y-1.5">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>

      <div className="space-y-1.5">
        <Skeleton className="h-5 w-12" />
        <Skeleton className="h-32 w-full" />
      </div>

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-1">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
        <Skeleton className="h-6 w-11 shrink-0 rounded-full" />
      </div>

      <div className="space-y-2">
        <Skeleton className="h-5 w-28" />
        <div className="flex gap-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="size-11 rounded-full" />
          ))}
        </div>
      </div>

      <div className="space-y-1">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-5 w-20" />
      </div>

      <div className="flex items-center gap-3">
        <Skeleton className="h-11 w-24" />
        <Skeleton className="h-5 w-28" />
      </div>
    </LoadingState>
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

// ganti seluruh fungsi ProfileError
export function ProfileError({ error, onRetry }) {
  const isNotFound = error.status === 404 || error.status === 400;

  let title = "Something went wrong";

  if (isNotFound) {
    title = "User not found";
  } else if (error.status === 429) {
    title = "Too many requests";
  } else if (error.status === null) {
    title = "Can't connect";
  }

  return (
    <Card className="p-8 text-center">
      <h1 className="text-xl font-semibold">{title}</h1>

      {isNotFound ? (
        <>
          <ErrorState
            message="Check the username in the address and try again."
            className="mt-2"
          />
          <div className="mt-5 flex justify-center">
            <Link to="/" className={LINK_BUTTON_PRIMARY}>
              Back to Home
            </Link>
          </div>
        </>
      ) : (
        <ErrorState
          error={error}
          noun="The profile"
          onRetry={onRetry}
          className="mt-2"
        />
      )}
    </Card>
  );
}
