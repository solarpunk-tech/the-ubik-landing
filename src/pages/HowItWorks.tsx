import { useTranslation } from "react-i18next";
import { DiscussButton } from "@/components/landing/DiscussButton";
import { MatrixField } from "@/components/landing/MatrixField";
import { PageShell } from "@/components/landing/PageShell";
import { LayerStack } from "@/components/landing/LayerStack";
import { Seo } from "@/components/seo/Seo";
import { appLink } from "@/lib/links";
import { trackEvent } from "@/lib/posthog";

export default function HowItWorks() {
  const { t } = useTranslation();

  return (
    <PageShell>
      <Seo
        title={t("learn.seo.title")}
        description={t("learn.seo.description")}
        canonical="https://theubik.com/platform/"
      />
      <main className="overflow-hidden">
        <section className="branded-page-hero relative border-b">
          <MatrixField variant="hero" density="medium" seed="how-it-works-page" />
          <div className="container-page section-y relative z-10 grid gap-10 lg:grid-cols-[0.88fr_1.12fr] lg:items-end">
            <div>
              <h1 className="mt-4 text-5xl font-semibold leading-[1.02] sm:text-6xl">
                {t("learn.title")}
              </h1>
            </div>
            <div className="max-w-xl lg:justify-self-end">
              <p className="text-lg leading-8 text-primary-foreground">
                {t("learn.lede")}
              </p>
              <DiscussButton location="how_it_works" label={t("learn.cta")} className="mt-6" />
              <a
                href={appLink("how_it_works_open_app")}
                onClick={() => trackEvent("cta_clicked", { cta: "open_app", location: "how_it_works" })}
                className="mt-4 block text-sm text-primary-foreground underline-offset-4 hover:underline"
              >
                {t("cta.openApp")}
              </a>
            </div>
          </div>
        </section>

        <LayerStack />

        <section className="container-page section-y">
          <DiscussButton location="how_it_works_footer" label={t("learn.cta")} />
        </section>
      </main>
    </PageShell>
  );
}
