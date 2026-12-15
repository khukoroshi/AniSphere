import { Pencil, Play } from "../../components/common/icons";
import { IconAction, Poster } from "./MyListParts";
import { ListTable, StatCells, StatusIndexCell, TitleCell } from "./ListShared";

function Row({ anime, index, onEdit, onStart, startingId }) {
  const isPlan = anime.anim_status === "plan to watch";
  const notes = anime.anim_personal_notes?.trim() || "";

  return (
    <tr className="group border-b border-border last:border-b-0 hover:bg-border/30">
      <StatusIndexCell anime={anime} index={index} />

      <td className="px-3 py-2">
        <div className="relative w-12 overflow-hidden rounded-md [@media(hover:none)]:w-16">
          <Poster src={anime.anim_img_url} className="aspect-2/3 w-full" />

          {/* Hover/focus actions on top of the poster (white on dark scrim: token exception). */}
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/60 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 motion-reduce:transition-none [@media(hover:none)]:bg-transparent [@media(hover:none)]:opacity-100">
            {isPlan && (
              <IconAction
                label={`Start watching ${anime.anim_title}`}
                loading={startingId === anime.anim_id}
                disabled={startingId !== null}
                onClick={() => onStart(anime)}
                size="poster"
              >
                <Play size={16} aria-hidden="true" className="fill-current" />
              </IconAction>
            )}
            <IconAction
              label={`Edit ${anime.anim_title}`}
              onClick={() => onEdit(anime)}
              size="poster"
            >
              <Pencil size={16} aria-hidden="true" />
            </IconAction>
          </div>
        </div>
      </td>

      <TitleCell anime={anime}>
        {notes && (
          <p className="mt-1 line-clamp-2 whitespace-pre-line text-xs text-muted">
            <span className="sr-only">Notes: </span>
            {notes}
          </p>
        )}
      </TitleCell>

      <StatCells anime={anime} />
    </tr>
  );
}

export default function MyListTable({
  animeList,
  sort,
  dir,
  onSort,
  onEdit,
  onStart,
  startingId,
}) {
  return (
    <ListTable caption="Your anime list" sort={sort} dir={dir} onSort={onSort}>
      {animeList.map((anime, index) => (
        <Row
          key={anime.anim_id}
          anime={anime}
          index={index}
          onEdit={onEdit}
          onStart={onStart}
          startingId={startingId}
        />
      ))}
    </ListTable>
  );
}
