import { Poster } from "../watchlist/MyListParts";
import {
  ListTable,
  StatCells,
  StatusIndexCell,
  TitleCell,
} from "../watchlist/ListShared";

function Row({ anime, index }) {
  return (
    <tr className="border-b border-border last:border-b-0 hover:bg-border/30">
      <StatusIndexCell anime={anime} index={index} />
      <td className="px-3 py-2">
        <Poster src={anime.anim_img_url} className="aspect-2/3 w-12" />
      </td>
      <TitleCell anime={anime} />
      <StatCells anime={anime} />
    </tr>
  );
}

// Read-only twin of MyListTable: same columns, no actions, no notes.
export default function PublicListTable({
  animeList,
  owner,
  sort,
  dir,
  onSort,
}) {
  return (
    <ListTable
      caption={`Anime list of ${owner}`}
      sort={sort}
      dir={dir}
      onSort={onSort}
    >
      {animeList.map((anime, index) => (
        <Row key={anime.anim_id} anime={anime} index={index} />
      ))}
    </ListTable>
  );
}
