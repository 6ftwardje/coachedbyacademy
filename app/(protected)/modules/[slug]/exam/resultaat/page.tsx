import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { getModuleExamReview } from "@/lib/exams";
import { getModuleBySlug } from "@/lib/modules";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ poging?: string | string[] }>;
};

const ATTEMPT_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ExamReviewPage({ params, searchParams }: Props) {
  const [{ slug }, { poging }] = await Promise.all([params, searchParams]);
  if (poging !== undefined && (typeof poging !== "string" || !ATTEMPT_ID_PATTERN.test(poging))) {
    notFound();
  }

  const moduleData = await getModuleBySlug(slug);
  if (!moduleData) notFound();

  const { review, error } = await getModuleExamReview(moduleData.id, { attemptId: poging });
  if (error) throw new Error("Het toetsresultaat kon niet worden geladen.");
  if (!review) notFound();

  const moduleHref = `/modules/${slug}`;
  const questions = review.questions ?? [];

  return (
    <div className="max-w-3xl">
      <PageHeader
        breadcrumbs={[
          { label: "Modules", href: "/modules" },
          { label: moduleData.title, href: moduleHref },
          { label: "Toetsresultaat" },
        ]}
        title="Toetsresultaat"
        description={review.examTitle}
        compact
      />

      <section className="cb-panel p-5 sm:p-7" aria-labelledby="score-heading">
        <h2 id="score-heading" className="cb-section-title">
          {review.passed ? "Geslaagd" : "Niet geslaagd"}
        </h2>
        <p className="cb-body mt-2">
          <strong>Score {review.score}%</strong>
          {review.correctCount != null && (
            <> · {review.correctCount} van {review.totalQuestions} juist</>
          )}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          {review.passed ? (
            <Link href="/modules" className="cb-btn cb-btn-primary">
              Naar het moduleoverzicht
            </Link>
          ) : (
            <Link href={`${moduleHref}/exam`} prefetch={false} className="cb-btn cb-btn-primary">
              Toets opnieuw maken
            </Link>
          )}
          <Link href={moduleHref} className="cb-btn cb-btn-secondary">
            Terug naar module
          </Link>
        </div>
      </section>

      <section className="mt-9" aria-labelledby="answers-heading">
        <h2 id="answers-heading" className="cb-h2">Bekijk je antwoorden</h2>
        {questions.length === 0 ? (
          <p className="cb-body mt-3">Voor deze poging is alleen je score beschikbaar.</p>
        ) : (
          <ol className="mt-3 divide-y divide-[var(--border)] border-y border-[var(--border)]" role="list">
            {questions.map((question) => (
              <li key={question.position} className="py-5">
                <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 sm:flex-nowrap">
                  <h3 className="min-w-0 font-semibold leading-snug">
                    <span className="sr-only">Vraag </span>
                    {question.position}. {question.questionText}
                  </h3>
                  <span className={`cb-badge shrink-0 ${question.isCorrect ? "cb-badge-completed" : "cb-badge-locked"}`}>
                    {question.isCorrect ? "Juist" : "Fout"}
                  </span>
                </div>
                <dl className="cb-body mt-3 max-w-[70ch] space-y-2">
                  <div>
                    <dt className="inline font-semibold">Jouw antwoord </dt>
                    <dd>{question.selectedOptionText}</dd>
                  </div>
                  {question.correctOptionText && (
                    <div>
                      <dt className="inline font-semibold">Juiste antwoord </dt>
                      <dd>{question.correctOptionText}</dd>
                    </div>
                  )}
                  <div>
                    <dt className="inline font-semibold">Uitleg </dt>
                    <dd>{question.feedback ?? "Voor deze vraag is geen uitleg beschikbaar."}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
