export default function LoadingState({
  message = "Loading...",
}) {
  return (
    <div
      role="status"
      className="
        flex flex-col items-center
        justify-center gap-3
        px-6 py-12
      "
    >
      <span
        aria-hidden="true"
        className="
          size-7 animate-spin
          rounded-full border-2
          border-border
          border-t-primary
          motion-reduce:animate-none
        "
      />

      <p className="text-body text-text-secondary">
        {message}
      </p>
    </div>
  );
}