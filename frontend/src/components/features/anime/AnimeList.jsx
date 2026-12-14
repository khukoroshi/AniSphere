import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useWatchlist } from "../../../features/watchlist/useWatchlist";

import AnimeCard from "./AnimeCard";
import EditAnimeModal from "./EditAnimeModal";
import Button from "../../common/Button";
import Card from "../../common/Card";
import ErrorApiPage from "../../common/ErrorApiPage";

import MyListCardRow from "../../../features/watchlist/MyListCardRow";
import MyListControls from "../../../features/watchlist/MyListControls";
import MyListSkeleton from "../../../features/watchlist/MyListSkeleton";
import MyListTable from "../../../features/watchlist/MyListTable";
import useMyListView from "../../../features/watchlist/useMyListView";
import { STATUS_FILTERS } from "../../../features/watchlist/statusFilters";
import { sortAnime } from "../../../features/watchlist/sortAnime";
import { getLayoutClasses } from "../../../utils/catalogLayout";

function AnimeList() {
  const {
    items: animeList,
    loading,
    error,
    update,
    increment,
    remove,
  } = useWatchlist();
  const [editingAnime, setEditingAnime] = useState(null);
  const view = useMyListView();
  const [startingId, setStartingId] = useState(null);
  const [startError, setStartError] = useState("");

  const [incrementError, setIncrementError] = useState(null); // { animId, message }

  // The message disappears after about 6 seconds.
  useEffect(() => {
    if (!incrementError) return undefined;
    const timer = setTimeout(() => setIncrementError(null), 6000);
    return () => clearTimeout(timer);
  }, [incrementError]);
  // =========================
  // START WATCHING (plan to watch -> watching)
  // =========================
  // PUT is a full update, so the current values are sent back with the new status.
  // rewatches is not sent, so the stored value stays the same.
  const handleStartWatching = async (anime) => {
    if (startingId !== null) return;

    setStartingId(anime.anim_id);
    setStartError("");

    try {
      await handleUpdate(anime.anim_id, {
        eps: anime.anim_current_episode,
        status: "watching",
        tier: anime.anim_tier ?? null,
        score: anime.anim_score ?? null,
        notes: anime.anim_personal_notes ?? null,
      });
    } catch (err) {
      setStartError(err.message);
    } finally {
      setStartingId(null);
    }
  };

  const handleIncrement = async (animId) => {
    setIncrementError(null);
    try {
      await increment(animId);
    } catch (err) {
      console.error("Failed to increment episode:", err);
      setIncrementError({ animId, message: err.message });
    }
  };

  // The modal shows its own inline confirmation, then calls this.
  const handleDeleteFromModal = async (animId) => {
    await remove(animId);
    setEditingAnime(null);
  };

  // Throws Error(message) on failure; the modal shows it.
  const handleUpdate = async (animId, formData) => {
    await update(animId, formData);
    setEditingAnime(null);
  };

  // handleStartWatching: TIDAK BERUBAH (tetap memanggil handleUpdate)

  // =========================
  // LOADING / ERROR
  // =========================
  if (loading) {
    return (
      <div className="space-y-8">
        <PageHeader count={null} />
        <MyListSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-8">
        <PageHeader count={null} />
        <ErrorApiPage error={error} />
      </div>
    );
  }

  // =========================
  // DERIVED VIEW DATA
  // =========================
  const watchingAnime = animeList.filter(
    (anime) => anime.anim_status === "watching",
  );

  const counts = Object.fromEntries(
    STATUS_FILTERS.map((filter) => [
      filter.value,
      filter.apiStatus
        ? animeList.filter((anime) => anime.anim_status === filter.apiStatus)
            .length
        : animeList.length,
    ]),
  );

  const activeFilter = STATUS_FILTERS.find(
    (filter) => filter.value === view.status,
  );
  const filteredAnime = activeFilter.apiStatus
    ? animeList.filter((anime) => anime.anim_status === activeFilter.apiStatus)
    : animeList;
  const visibleAnime = sortAnime(filteredAnime, view.sort, view.dir);

  // =========================
  // EMPTY
  // =========================
  if (animeList.length === 0) {
    return (
      <div className="space-y-8">
        <PageHeader count={0} />
        <Card className="p-10 text-center">
          <h2 className="text-xl font-semibold text-fg">Your list is empty</h2>
          <p className="mt-2 text-muted">Add anime you want to watch.</p>
          <Link
            to="/"
            className="mt-4 inline-block rounded-sm font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            Browse anime
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-10">
        <PageHeader count={animeList.length} />

        {/* CURRENTLY WATCHING */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {watchingAnime.map((anime) => (
            <AnimeCard
              key={anime.anim_id}
              anime={anime}
              onIncrement={handleIncrement}
              onEdit={() => setEditingAnime(anime)}
              actionError={
                incrementError?.animId === anime.anim_id
                  ? incrementError.message
                  : null
              }
            />
          ))}
        </div>

        {/* ALL STATUSES */}
        <section aria-labelledby="mylist-table-heading">
          <SectionHeader
            id="mylist-table-heading"
            title={activeFilter.heading}
            count={filteredAnime.length}
          >
            <MyListControls
              status={view.status}
              counts={counts}
              onStatusChange={view.setStatus}
              sort={view.sort}
              dir={view.dir}
              onSortChange={view.setSort}
              onToggleDir={view.toggleDir}
            />
          </SectionHeader>

          {filteredAnime.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="font-semibold text-fg">No anime with this status</p>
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
              {startError && (
                <p
                  role="alert"
                  className="mb-3 text-sm font-medium text-danger"
                >
                  {startError}
                </p>
              )}

              <MyListTable
                animeList={visibleAnime}
                sort={view.sort}
                dir={view.dir}
                onSort={view.toggleSort}
                onEdit={setEditingAnime}
                onStart={handleStartWatching}
                startingId={startingId}
              />

              <ul className={`${getLayoutClasses("grid")} lg:hidden`}>
                {visibleAnime.map((anime) => (
                  <MyListCardRow
                    key={anime.anim_id}
                    anime={anime}
                    onEdit={setEditingAnime}
                    onStart={handleStartWatching}
                    startingId={startingId}
                  />
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      {/* EDIT MODAL */}
      {editingAnime && (
        <EditAnimeModal
          anime={editingAnime}
          onClose={() => setEditingAnime(null)}
          onSave={handleUpdate}
          onDelete={handleDeleteFromModal}
        />
      )}
    </>
  );
}

function PageHeader({ count }) {
  return (
    <header>
      <h1 className="text-3xl font-bold tracking-tight text-fg">My List</h1>
      {count !== null && (
        <p className="mt-1 text-sm text-muted">{count} anime</p>
      )}
    </header>
  );
}

function SectionHeader({ id, title, count, children }) {
  return (
    <div className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <h2 id={id} className="text-2xl font-bold text-fg">
          {title}
        </h2>
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">
          {count} anime
        </p>
      </div>
      {children}
    </div>
  );
}
export default AnimeList;
