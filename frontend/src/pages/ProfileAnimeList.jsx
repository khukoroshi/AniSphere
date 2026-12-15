import { useEffect, useId } from "react";
import { Link, useParams } from "react-router-dom";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/common/StateBlocks";

import MainLayout from "../layouts/MainLayout";
import Button from "../components/common/Button";
import Card from "../components/common/Card";
import Select from "../components/common/Select";
import Skeleton from "../components/common/Skeleton";
import { ArrowDown, ArrowUp, ChevronLeft } from "../components/common/icons";
import { useAuth } from "../context/useAuth";
import useProfile from "../features/profile/useProfile";
import useProfileAnimeList from "../features/profile/useProfileAnimeList";
import PublicListTabs from "../features/profile/PublicListTabs";
import PublicListTable from "../features/profile/PublicListTable";
import PublicListCard from "../features/profile/PublicListCard";
import {
  ProfileError,
  ProfileSkeleton,
} from "../features/profile/ProfileStatus";
import { SORT_OPTIONS, sortAnime } from "../features/watchlist/sortAnime";
import { STATUS_FILTERS } from "../features/watchlist/statusFilters";
import useMyListView from "../features/watchlist/useMyListView";
import { getLayoutClasses } from "../utils/catalogLayout";

function ListSkeleton() {
  return (
    <LoadingState label="Loading anime list…" className="space-y-3">
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton key={index} className="h-20 w-full" />
      ))}
    </LoadingState>
  );
}

function ProfileAnimeList() {
  const { username } = useParams();
  const { user } = useAuth();
  const { data: profile, loading, error, refetch } = useProfile(username);

  // Private profiles of other people: no request at all.
  const canView = Boolean(profile) && (profile.isSelf || !profile.isPrivate);
  const list = useProfileAnimeList(username, canView);
  const view = useMyListView();

  const tabsId = useId();
  const panelId = useId();

  useEffect(() => {
    if (!profile) return;

    const previousTitle = document.title;
    document.title = `${profile.displayName}'s anime list - AniSphere`;

    return () => {
      document.title = previousTitle;
    };
  }, [profile]);

  let content;

  if (loading) {
    content = <ProfileSkeleton />;
  } else if (error) {
    content = <ProfileError error={error} onRetry={refetch} />;
  } else {
    const profilePath = `/u/${encodeURIComponent(profile.username)}`;
    const activeFilter = STATUS_FILTERS.find(
      (filter) => filter.value === view.status,
    );

    let body;

    if (!canView) {
      body = (
        <Card className="p-6">
          <h2 className="text-lg font-semibold">This profile is private</h2>
          <p className="mt-2 text-sm text-muted">
            The anime list is only visible to the profile owner.
          </p>
        </Card>
      );
    } else if (list.loading) {
      body = <ListSkeleton />;
    } else if (list.error) {
      body = (
        <ErrorState
          variant="card"
          error={list.error}
          noun="The anime list"
          onRetry={list.retry}
        />
      );
    } else if (list.items.length === 0) {
      body = (
        <Card className="p-10 text-center">
          <EmptyState message="No anime in this list yet." />
        </Card>
      );
    } else {
      const counts = Object.fromEntries(
        STATUS_FILTERS.map((filter) => [
          filter.value,
          filter.apiStatus
            ? list.items.filter((a) => a.anim_status === filter.apiStatus)
                .length
            : list.items.length,
        ]),
      );
      const filtered = activeFilter.apiStatus
        ? list.items.filter((a) => a.anim_status === activeFilter.apiStatus)
        : list.items;
      const visible = sortAnime(filtered, view.sort, view.dir);
      const DirIcon = view.dir === "asc" ? ArrowUp : ArrowDown;

      body = (
        <>
          <PublicListTabs
            idPrefix={tabsId}
            panelId={panelId}
            value={view.status}
            counts={counts}
            onChange={view.setStatus}
          />

          {/* Below lg the table headers are gone, so sorting moves here. */}
          <div className="mt-4 flex items-end gap-2 lg:hidden">
            <Select
              label="Sort by"
              value={view.sort}
              onChange={(event) => view.setSort(event.target.value)}
              className="min-w-0 flex-1 sm:w-44 sm:flex-none"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            <Button
              variant="secondary"
              onClick={view.toggleDir}
              aria-label={
                view.dir === "asc" ? "Sort ascending" : "Sort descending"
              }
            >
              <DirIcon size={18} aria-hidden="true" />
            </Button>
          </div>

          <div
            role="tabpanel"
            id={panelId}
            aria-labelledby={`${tabsId}-${view.status}`}
            className="mt-4"
          >
            {filtered.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="font-semibold text-fg">
                  No anime with this status
                </p>
                <Button
                  variant="secondary"
                  className="mt-4"
                  onClick={() => view.setStatus("all")}
                >
                  Show all
                </Button>
              </Card>
            ) : (
              <>
                <PublicListTable
                  animeList={visible}
                  owner={profile.displayName}
                  sort={view.sort}
                  dir={view.dir}
                  onSort={view.toggleSort}
                />
                <ul className={`${getLayoutClasses("grid")} lg:hidden`}>
                  {visible.map((anime) => (
                    <PublicListCard key={anime.anim_id} anime={anime} />
                  ))}
                </ul>
              </>
            )}
          </div>
        </>
      );
    }

    content = (
      <div className="space-y-6">
        <Link
          to={profilePath}
          className="inline-flex min-h-11 items-center gap-1 rounded-sm text-sm text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <ChevronLeft size={18} aria-hidden="true" />
          Back to profile
        </Link>

        <header>
          <h1 className="wrap-break-words text-3xl font-bold tracking-tight text-fg">
            {`${profile.displayName}'s anime list`}
          </h1>
          <p className="mt-1 text-sm text-muted">
            @{profile.username}
            {canView && !list.loading && !list.error
              ? ` · ${list.total} anime`
              : ""}
          </p>
        </header>

        {body}
      </div>
    );
  }

  return <MainLayout username={user?.name}>{content}</MainLayout>;
}

export default ProfileAnimeList;
