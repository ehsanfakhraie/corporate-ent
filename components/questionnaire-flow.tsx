"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  CloudIcon,
  LockIcon,
  RefreshIcon,
  SparkIcon,
} from "@/components/icons";
import {
  clearCompletion,
  getCompletion,
  saveCompletion,
  type CompletionReceipt,
} from "@/lib/local-persistence";
import {
  dimensionLabels,
  dimensionOrder,
  questionnaire,
  questions,
  type Score,
} from "@/lib/questionnaire";
import type { AnswerMap, ScoreSummary } from "@/lib/scoring";
import type { Respondent } from "@/lib/submission";

const PROGRESS_KEY = `cea-progress:${questionnaire.id}:${questionnaire.version}`;
const EMPTY_RESPONDENT: Respondent = { fullName: "", organization: "", role: "" };

type Screen = "intro" | "profile" | "question" | "submitting" | "complete";

type SavedProgress = {
  schemaVersion: 1;
  questionnaireId: string;
  questionnaireVersion: string;
  clientSubmissionId: string;
  startedAt: string;
  respondent: Respondent;
  answers: AnswerMap;
  currentIndex: number;
};

type SubmitResponse = {
  ok: boolean;
  message?: string;
  submissionId: string;
  submittedAt: string;
  scores: ScoreSummary;
};

const persianNumber = (value: number) =>
  new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 }).format(value);

function createSubmissionId() {
  return crypto.randomUUID();
}

function isSavedProgress(value: unknown): value is SavedProgress {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<SavedProgress>;
  return (
    item.schemaVersion === 1 &&
    item.questionnaireId === questionnaire.id &&
    item.questionnaireVersion === questionnaire.version &&
    typeof item.clientSubmissionId === "string" &&
    typeof item.startedAt === "string" &&
    typeof item.currentIndex === "number" &&
    item.currentIndex >= 0 &&
    item.currentIndex < questions.length &&
    !!item.respondent &&
    !!item.answers
  );
}

function Logo() {
  return (
    <div className="brand" aria-label="ممیزی کارآفرینی سازمانی">
      <span className="brand-mark">
        <span />
        <span />
        <span />
      </span>
      <span className="brand-copy">
        <b>دیدبان</b>
        <small>ممیزی سازمانی</small>
      </span>
    </div>
  );
}

function AppShell({ children, compact = false }: { children: React.ReactNode; compact?: boolean }) {
  return (
    <main className={compact ? "app-shell app-shell-compact" : "app-shell"}>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="site-header">
        <Logo />
        <span className="header-chip">
          <LockIcon width={16} />
          امن و محرمانه
        </span>
      </header>
      {children}
    </main>
  );
}

function ScoreResults({ scores }: { scores: ScoreSummary }) {
  return (
    <div className="results-list">
      {dimensionOrder.map((dimension) => {
        const value = scores[dimension].percentage;
        return (
          <div className="result-row" key={dimension}>
            <div className="result-heading">
              <span>{dimensionLabels[dimension]}</span>
              <strong>{value === null ? "—" : `${persianNumber(value)}٪`}</strong>
            </div>
            <div className="result-track">
              <span style={{ width: `${value ?? 0}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function QuestionnaireFlow() {
  const [screen, setScreen] = useState<Screen>("intro");
  const [ready, setReady] = useState(false);
  const [savedProgress, setSavedProgress] = useState<SavedProgress | null>(null);
  const [completion, setCompletion] = useState<CompletionReceipt | null>(null);
  const [respondent, setRespondent] = useState<Respondent>(EMPTY_RESPONDENT);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [startedAt, setStartedAt] = useState("");
  const [clientSubmissionId, setClientSubmissionId] = useState("");
  const [error, setError] = useState("");

  const currentQuestion = questions[currentIndex];
  const visitedCount = Object.keys(answers).length;
  const answeredCount = Object.values(answers).filter(
    (answer) => typeof answer === "number",
  ).length;

  useEffect(() => {
    let active = true;
    async function hydrate() {
      let localProgress: SavedProgress | null = null;
      try {
        const raw = localStorage.getItem(PROGRESS_KEY);
        if (raw) {
          const parsed: unknown = JSON.parse(raw);
          if (isSavedProgress(parsed)) localProgress = parsed;
        }
      } catch {
        localStorage.removeItem(PROGRESS_KEY);
      }

      let receipt: CompletionReceipt | null = null;
      try {
        receipt = await getCompletion(questionnaire.id);
      } catch {
        // IndexedDB can be unavailable in strict private modes; progress still works.
      }

      if (!active) return;
      setSavedProgress(localProgress);
      if (receipt) {
        setCompletion(receipt);
        setScreen("complete");
      }
      setReady(true);
    }
    hydrate();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!ready || !clientSubmissionId || screen === "intro" || screen === "complete") return;
    const progress: SavedProgress = {
      schemaVersion: 1,
      questionnaireId: questionnaire.id,
      questionnaireVersion: questionnaire.version,
      clientSubmissionId,
      startedAt,
      respondent,
      answers,
      currentIndex,
    };
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  }, [answers, clientSubmissionId, currentIndex, ready, respondent, screen, startedAt]);

  const progressPercent = useMemo(
    () => ((currentIndex + 1) / questions.length) * 100,
    [currentIndex],
  );

  function startFresh() {
    const now = new Date().toISOString();
    setSavedProgress(null);
    setRespondent(EMPTY_RESPONDENT);
    setAnswers({});
    setCurrentIndex(0);
    setStartedAt(now);
    setClientSubmissionId(createSubmissionId());
    setError("");
    setScreen("profile");
  }

  function returnToIntro() {
    if (clientSubmissionId) {
      setSavedProgress({
        schemaVersion: 1,
        questionnaireId: questionnaire.id,
        questionnaireVersion: questionnaire.version,
        clientSubmissionId,
        startedAt,
        respondent,
        answers,
        currentIndex,
      });
    }
    setScreen("intro");
  }

  function resume() {
    if (!savedProgress) return;
    setRespondent(savedProgress.respondent);
    setAnswers(savedProgress.answers);
    setCurrentIndex(savedProgress.currentIndex);
    setStartedAt(savedProgress.startedAt);
    setClientSubmissionId(savedProgress.clientSubmissionId);
    setScreen(
      savedProgress.respondent.fullName && savedProgress.respondent.organization
        ? "question"
        : "profile",
    );
  }

  function submitProfile(event: FormEvent) {
    event.preventDefault();
    if (respondent.fullName.trim().length < 2 || respondent.organization.trim().length < 2) {
      setError("لطفاً نام و سازمان را کامل وارد کنید.");
      return;
    }
    setError("");
    setScreen("question");
  }

  function chooseScore(score: Score) {
    setAnswers((current) => ({ ...current, [currentQuestion.id]: score }));
    setError("");
  }

  function skipQuestion() {
    const updated = { ...answers, [currentQuestion.id]: null };
    setAnswers(updated);
    advance(updated);
  }

  function advance(nextAnswers = answers) {
    if (!Object.prototype.hasOwnProperty.call(nextAnswers, currentQuestion.id)) {
      setError("یک امتیاز انتخاب کنید یا «قابل امتیازدهی نیست» را بزنید.");
      return;
    }
    setError("");
    if (currentIndex === questions.length - 1) {
      void submitAnswers(nextAnswers);
    } else {
      setCurrentIndex((index) => index + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function submitAnswers(finalAnswers: AnswerMap) {
    if (!questions.every((question) => Object.prototype.hasOwnProperty.call(finalAnswers, question.id))) {
      setError("هنوز چند پرسش بررسی نشده است.");
      return;
    }
    setScreen("submitting");
    setError("");
    try {
      const response = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientSubmissionId,
          respondent,
          startedAt,
          answers: questions.map((question) => ({
            questionId: question.id,
            score: finalAnswers[question.id],
          })),
        }),
      });
      const data = (await response.json()) as SubmitResponse;
      if (!response.ok || !data.ok) {
        throw new Error(data.message || "ثبت پاسخ‌ها انجام نشد.");
      }
      const receipt: CompletionReceipt = {
        questionnaireId: questionnaire.id,
        submissionId: data.submissionId || clientSubmissionId,
        submittedAt: data.submittedAt || new Date().toISOString(),
        scores: data.scores,
      };
      try {
        await saveCompletion(receipt);
      } catch {
        // Successful server submissions should not be repeated if local DB is blocked.
      }
      localStorage.removeItem(PROGRESS_KEY);
      setSavedProgress(null);
      setCompletion(receipt);
      setScreen("complete");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "ارتباط با سرور برقرار نشد. پاسخ‌های شما محفوظ است.",
      );
      setScreen("question");
    }
  }

  async function restart() {
    try {
      await clearCompletion(questionnaire.id);
    } catch {
      // Continue; browsers may block IndexedDB deletion in private mode.
    }
    localStorage.removeItem(PROGRESS_KEY);
    setCompletion(null);
    setSavedProgress(null);
    startFresh();
  }

  if (!ready) {
    return (
      <AppShell>
        <section className="loading-card" aria-live="polite">
          <span className="loader" />
          <p>در حال آماده‌سازی پرسشنامه…</p>
        </section>
      </AppShell>
    );
  }

  if (screen === "complete" && completion) {
    return (
      <AppShell>
        <section className="complete-card">
          <div className="success-orbit">
            <span className="success-mark"><CheckIcon width={42} height={42} /></span>
          </div>
          <span className="eyebrow success-eyebrow">ثبت نهایی انجام شد</span>
          <h1>از همراهی شما سپاسگزاریم</h1>
          <p className="complete-lead">
            پاسخ‌های شما با موفقیت ذخیره شد. نتیجه این ارزیابی، تصویری از وضعیت فعلی
            کارآفرینی در سازمان ارائه می‌کند.
          </p>
          <div className="results-card">
            <div className="results-title">
              <span>نمای کلی امتیازها</span>
              <small>از ۱۰۰</small>
            </div>
            <ScoreResults scores={completion.scores} />
          </div>
          <div className="receipt-line">
            <CheckIcon width={18} />
            رسید تکمیل روی این دستگاه ذخیره شد
          </div>
          <button className="text-button restart-button" type="button" onClick={restart}>
            <RefreshIcon width={18} />
            ثبت پاسخ جدید
          </button>
        </section>
      </AppShell>
    );
  }

  if (screen === "profile") {
    return (
      <AppShell compact>
        <section className="form-card">
          <button className="back-link" type="button" onClick={returnToIntro}>
            <ArrowRightIcon width={18} /> بازگشت
          </button>
          <span className="eyebrow">پیش از شروع</span>
          <h1>کمی درباره شما</h1>
          <p>این اطلاعات کمک می‌کند نتایج هر سازمان به‌درستی دسته‌بندی شود.</p>
          <form onSubmit={submitProfile}>
            <label>
              <span>نام و نام خانوادگی</span>
              <input
                autoComplete="name"
                autoFocus
                maxLength={100}
                placeholder="مثلاً سارا احمدی"
                value={respondent.fullName}
                onChange={(event) =>
                  setRespondent((current) => ({ ...current, fullName: event.target.value }))
                }
              />
            </label>
            <label>
              <span>نام سازمان</span>
              <input
                autoComplete="organization"
                maxLength={150}
                placeholder="نام شرکت یا سازمان"
                value={respondent.organization}
                onChange={(event) =>
                  setRespondent((current) => ({ ...current, organization: event.target.value }))
                }
              />
            </label>
            <label>
              <span>سمت <small>(اختیاری)</small></span>
              <input
                autoComplete="organization-title"
                maxLength={100}
                placeholder="مثلاً مدیر منابع انسانی"
                value={respondent.role}
                onChange={(event) =>
                  setRespondent((current) => ({ ...current, role: event.target.value }))
                }
              />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="primary-button" type="submit">
              شروع پرسشنامه <ArrowLeftIcon />
            </button>
          </form>
          <p className="privacy-note"><LockIcon width={16} /> اطلاعات شما محرمانه نگهداری می‌شود.</p>
        </section>
      </AppShell>
    );
  }

  if (screen === "question" || screen === "submitting") {
    const selected = answers[currentQuestion.id];
    const hasSelection = Object.prototype.hasOwnProperty.call(answers, currentQuestion.id);
    return (
      <AppShell compact>
        <section className="questionnaire-wrap">
          <div className="progress-head">
            <button
              className="round-button"
              type="button"
              aria-label="پرسش قبلی"
              disabled={currentIndex === 0 || screen === "submitting"}
              onClick={() => setCurrentIndex((index) => Math.max(0, index - 1))}
            >
              <ArrowRightIcon />
            </button>
            <div className="progress-copy">
              <div>
                <strong>پرسش {persianNumber(currentIndex + 1)}</strong>
                <span>از {persianNumber(questions.length)}</span>
              </div>
              <div className="progress-track" role="progressbar" aria-valuenow={currentIndex + 1} aria-valuemax={questions.length}>
                <span style={{ width: `${progressPercent}%` }} />
              </div>
            </div>
            <span className="save-state"><CloudIcon width={20} /> ذخیره خودکار</span>
          </div>

          <article className="question-card" key={currentQuestion.id}>
            <div className="question-meta">
              <span>{currentQuestion.sectionTitle.replace(/^بخش (اول|دوم):\s*/, "")}</span>
              <small>{currentQuestion.dimensionLabel}</small>
            </div>
            <h1>{currentQuestion.text}</h1>
            <p className="question-prompt">این گزاره تا چه اندازه درباره سازمان شما درست است؟</p>

            <div className="scale-ends" aria-hidden="true">
              <span>اصلاً درست نیست</span>
              <span>کاملاً درست است</span>
            </div>
            <div className="score-grid" role="radiogroup" aria-label="انتخاب امتیاز از یک تا شش">
              {([1, 2, 3, 4, 5, 6] as Score[]).map((score) => (
                <button
                  className={selected === score ? "score-button selected" : "score-button"}
                  key={score}
                  type="button"
                  role="radio"
                  aria-checked={selected === score}
                  onClick={() => chooseScore(score)}
                  disabled={screen === "submitting"}
                >
                  {selected === score && <CheckIcon width={17} className="score-check" />}
                  {persianNumber(score)}
                </button>
              ))}
            </div>

            <button
              className={selected === null ? "skip-button selected-skip" : "skip-button"}
              type="button"
              onClick={skipQuestion}
              disabled={screen === "submitting"}
            >
              این گزاره قابل امتیازدهی نیست
            </button>
            {error && <p className="form-error question-error" role="alert">{error}</p>}
          </article>

          <div className="question-actions">
            <div className="answered-note">
              {persianNumber(answeredCount)} پاسخ از {persianNumber(visitedCount)} پرسش بررسی‌شده
            </div>
            <button
              className="primary-button next-button"
              type="button"
              disabled={!hasSelection || screen === "submitting"}
              onClick={() => advance()}
            >
              {screen === "submitting" ? (
                <><span className="button-loader" /> در حال ثبت…</>
              ) : currentIndex === questions.length - 1 ? (
                <>ثبت نهایی <CheckIcon /></>
              ) : (
                <>پرسش بعدی <ArrowLeftIcon /></>
              )}
            </button>
          </div>
        </section>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <section className="hero-card">
        <div className="hero-visual" aria-hidden="true">
          <div className="visual-ring ring-one" />
          <div className="visual-ring ring-two" />
          <div className="visual-core"><SparkIcon width={34} height={34} /></div>
          <span className="visual-dot dot-one" />
          <span className="visual-dot dot-two" />
          <span className="visual-dot dot-three" />
        </div>
        <div className="hero-copy">
          <span className="eyebrow">نگاهی دقیق‌تر به سازمان شما</span>
          <h1>ممیزی کارآفرینی<br /><em>سازمانی</em></h1>
          <p>{questionnaire.description}</p>
          <div className="hero-facts">
            <span><ClockIcon /> حدود ۱۲ دقیقه</span>
            <span><CloudIcon /> ذخیره خودکار پیشرفت</span>
          </div>
          {savedProgress ? (
            <div className="resume-box">
              <div>
                <strong>ادامه از جایی که بودید</strong>
                <span>{persianNumber(Object.keys(savedProgress.answers).length)} پرسش بررسی شده است</span>
              </div>
              <button className="primary-button" type="button" onClick={resume}>
                ادامه پرسشنامه <ArrowLeftIcon />
              </button>
              <button className="text-button" type="button" onClick={startFresh}>شروع دوباره</button>
            </div>
          ) : (
            <button className="primary-button hero-button" type="button" onClick={startFresh}>
              شروع پرسشنامه <ArrowLeftIcon />
            </button>
          )}
          <small className="hero-note">پاسخ درست یا غلطی وجود ندارد؛ برداشت واقعی شما مهم است.</small>
        </div>
      </section>
      <section className="dimension-strip" aria-label="ابعاد ارزیابی">
        {questionnaire.dimensions.map((dimension, index) => (
          <span key={dimension.id}><i>{persianNumber(index + 1)}</i>{dimension.label}</span>
        ))}
      </section>
    </AppShell>
  );
}
