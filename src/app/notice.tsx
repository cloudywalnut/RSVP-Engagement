import { Bow } from "./bow";

export function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="page page-center">
      <article className="card card-small">
        <div className="gems" aria-hidden="true" />
        <div className="panel">
          <div className="notice">
            <Bow className="notice-bow" />
            <h1>{title}</h1>
            {children}
          </div>
        </div>
      </article>
    </main>
  );
}
