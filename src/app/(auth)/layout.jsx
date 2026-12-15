import {
  FiLayers,
  FiCheckCircle,
} from "react-icons/fi";

const benefits = [
  "Private and secure workspace",
  "Effortless issue tracking",
  "Clear progress at every step",
];

function Brand({ dark = false }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex size-10 items-center justify-center rounded-card bg-primary text-primary-foreground">
        <FiLayers size={22} aria-hidden="true" />
      </div>

      <span
        className={`text-component-title ${
          dark ? "text-primary-foreground" : "text-text-primary"
        }`}
      >
        IssueFlow
      </span>
    </div>
  );
}

export default function AuthLayout({ children }) {
  return (
    <div className="grid min-h-dvh bg-surface lg:grid-cols-2">

      <aside className="hidden flex-col justify-between bg-foreground p-12 text-primary-foreground lg:flex xl:p-16">

        <Brand dark />

        <div className="max-w-lg">
          <h2 className="text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
            Less chaos.
            <br />
            More progress.
          </h2>

          <p className="mt-5 text-base leading-relaxed text-primary-foreground/80">
            Your private workspace to organize, track
            and resolve software issues.
          </p>

          <ul className="mt-10 space-y-5">
            {benefits.map((benefit) => (
              <li
                key={benefit}
                className="flex items-center gap-3"
              >
                <FiCheckCircle
                  size={20}
                  aria-hidden="true"
                  className="shrink-0 text-focus-ring"
                />

                <span className="text-sm text-primary-foreground/90">
                  {benefit}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-caption text-primary-foreground/70">
          IssueFlow · Built for better workflows.
        </p>

      </aside>

      <main className="flex flex-col justify-center px-6 py-10 sm:px-12">

        <div className="mx-auto mb-10 w-full max-w-sm lg:hidden">
          <Brand />
        </div>

        <div className="flex w-full justify-center">
          {children}
        </div>

      </main>

    </div>
  );
}