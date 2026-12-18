import { Link } from "react-router-dom";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { PageShell } from "@/components/landing/PageShell";
import { Seo } from "@/components/seo/Seo";

/** Rendered for every unknown URL and shipped as dist/404.html (Netlify serves it with a 404 status). */
export default function NotFound() {
  return (
    <PageShell>
      <Seo title="Page not found | ubik" description="This page does not exist on theubik.com." noindex />
      <main className="container-page section-y">
        <div className="max-w-2xl">
          <h1 className="home-display">Page not found</h1>
          <p className="mt-5 text-base leading-8 text-muted-foreground">
            The page you were looking for is not here. It may have moved, or the link may be mistyped.
          </p>
          <Link to="/" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
            Back to the homepage <ArrowRightIcon aria-hidden />
          </Link>
        </div>
      </main>
    </PageShell>
  );
}
