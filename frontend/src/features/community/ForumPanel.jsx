import { useId } from "react";
import { Link } from "react-router-dom";

import Card from "../../components/common/Card";
import { MessagesSquare } from "../../components/common/icons";
import { LINK_BUTTON_SECONDARY } from "../../components/common/linkButtonClasses";
import cx from "../../utils/cx";

function ForumPanel({ className = "" }) {
  const titleId = useId();

  return (
    <Card
      as="section"
      aria-labelledby={titleId}
      className={cx("flex h-full flex-col gap-3 p-5", className)}
    >
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-canvas text-accent">
          <MessagesSquare className="size-5" aria-hidden="true" />
        </span>
        <h2 id={titleId} className="text-lg font-semibold text-fg">
          Community
        </h2>
      </div>
      <p className="text-sm leading-6 text-muted">
        Talk about your favorite anime with other fans. Share a post and like
        what others share.
      </p>
      <Link
        to="/community"
        className={cx(LINK_BUTTON_SECONDARY, "mt-auto self-start")}
      >
        Open community
      </Link>
    </Card>
  );
}

export default ForumPanel;
