import { Link } from "react-router-dom";
import cx from "../../../utils/cx";
import Card from "../../common/Card";
import { ChevronLeft } from "../../common/icons";

export default function AuthCard({
  title,
  description,
  children,
  footer,
  fullScreen = true, // false: dipakai pratinjau /design
}) {
  return (
    <div
      className={cx(
        "flex items-center justify-center bg-canvas px-4 py-8",
        fullScreen ? "min-h-screen" : "",
      )}
    >
      <Card className="w-full max-w-sm p-6 sm:p-8">
        <Link
          to="/"
          className="-ml-2 mb-2 inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-sm text-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:min-h-8"
        >
          <ChevronLeft size={16} aria-hidden="true" />
          Back to home
        </Link>
        <h1 className="text-2xl font-bold text-fg">{title}</h1>
        {/* bagian bawah (description, children, footer) tidak berubah */}
        {description && (
          <p className="mt-1 mb-6 text-sm text-muted">{description}</p>
        )}
        {children}
        {footer && (
          <p className="mt-6 text-center text-sm text-muted">{footer}</p>
        )}
      </Card>
    </div>
  );
}
