import Button from "./Button";
import { SERVER_WAKING_MESSAGE } from "../../services/api";

const ErrorApiPage = ({ error, onRetry = () => window.location.reload() }) => {
  const isWaking = error === SERVER_WAKING_MESSAGE;

  return (
    <div role="alert" className="mt-12.5 text-center text-danger">
      <h3>Failed to Load Anime Data</h3>
      <p>{error}</p>
      {isWaking ? (
        <div className="mt-3">
          <Button onClick={onRetry}>Retry</Button>
        </div>
      ) : (
        <p className="text-sm text-muted">
          The anime API server may be down or busy. Please refresh the page and
          try again in a moment.
        </p>
      )}
    </div>
  );
};

export default ErrorApiPage;
