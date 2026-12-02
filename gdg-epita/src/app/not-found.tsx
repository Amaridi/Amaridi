import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid-bg flex min-h-screen flex-col items-center justify-center px-5 text-center">
      <p className="font-mono text-sm text-muted">HTTP 404 · route not found</p>
      <h1 className="display mt-4 text-[clamp(5rem,20vw,14rem)]"><span className="text-g-red">&lt;</span>404<span className="text-g-green">/&gt;</span></h1>
      <p className="mt-4 max-w-md text-muted">This page compiled to nothing. Maybe the event moved, maybe it never existed.</p>
      <Link href="/" className="btn btn-primary mt-10">Return to base</Link>
    </div>
  );
}
