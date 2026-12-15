import AnimeStatsCard from "./AnimeStatsCard";
import LastUpdatesCard from "./LastUpdatesCard";
import ScoreDistribution from "./ScoreDistribution";

function ProfileStats({ stats, isSelf, username, lastUpdates }) {
  return (
    <div className="space-y-8">
      <section aria-labelledby="profile-statistics-heading">
        <h2 id="profile-statistics-heading" className="text-xl font-semibold">
          Statistics
        </h2>

        {/* No items-start: both cards stretch to the same height at xl. */}
        <div className="mt-3 grid grid-cols-1 gap-4 xl:grid-cols-2">
          <AnimeStatsCard stats={stats} isSelf={isSelf} />
          <LastUpdatesCard
            updates={lastUpdates}
            username={username}
            isSelf={isSelf}
          />
        </div>
      </section>

      <ScoreDistribution
        distribution={stats.scoreDistribution}
        meanScore={stats.meanScore}
      />
    </div>
  );
}

export default ProfileStats;
