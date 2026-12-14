const ErrorApiPage = ({ error }) => {
  return (
    <div role="alert" className="mt-12.5 text-center text-danger">
      <h3>Failed to Load Anime Data</h3>
      <p>{error}</p>
      <p className="text-sm text-muted">
        The anime API server may be down or busy. Please refresh the page and
        try again in a moment.
      </p>
    </div>
  );
};

export default ErrorApiPage;
