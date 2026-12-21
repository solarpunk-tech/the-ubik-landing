import { useTranslation } from "react-i18next";
import { Link } from "@/lib/locale-link";
import { DiscussButton } from "@/components/landing/DiscussButton";
import { MatrixField } from "@/components/landing/MatrixField";
import { PageShell } from "@/components/landing/PageShell";
import { LayerStack } from "@/components/landing/LayerStack";
import { Seo } from "@/components/seo/Seo";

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
            </div>
          </div>
        </section>

        <LayerStack />

        <section className="container-page section-y">
          <DiscussButton location="how_it_works_footer" label={t("learn.cta")} />
          <p className="mt-6 text-sm">
            <Link to="/compare/" className="font-medium text-primary-text hover:underline">{t("learn.compareLink")} →</Link>
          </p>
        </section>
      </main>
    </PageShell>
  );
}
