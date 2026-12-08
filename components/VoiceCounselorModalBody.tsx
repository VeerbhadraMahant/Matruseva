"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import {
  SpeakerHigh,
  Play,
  Pause,
  ArrowCounterClockwise,
  WhatsappLogo,
  Copy,
  Check,
  X,
  Sparkle,
  Heartbeat,
  Pill,
  Baby,
  CalendarCheck,
  WarningCircle,
} from "@phosphor-icons/react";
import {
  generateCounseling,
  COUNSELING_LANGUAGES,
  type CounselingLanguage,
  type CounselingPatientData,
} from "@/lib/voiceCounselor";
import { isPatientSharingEnabled, normalizeIndianPhone, whatsAppChatLink } from "@/lib/whatsapp";
import { createListenLink } from "@/app/(app)/patients/[id]/actions";
import { useLocale, useT } from "@/lib/i18n/provider";
import { PatientDetailDialog } from "@/components/PatientDetailDialog";
import { useCounsellingSpeech } from "@/components/useCounsellingSpeech";



export function VoiceCounselorModal({
  data,
  onClose,
}: {
  data: CounselingPatientData;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const [lang, setLang] = useState<CounselingLanguage>("hi");
  const [customNote, setCustomNote] = useState("");
  const [speechRate, setSpeechRate] = useState(0.92);
  const [copyState, setCopyState] = useState<{ key: string; status: "copying" | "copied" | "failed" } | null>(null);
  const copyAttempt = useRef(0);
  const copyPending = useRef(false);
  const [shareOpen, setShareOpen] = useState(false);
  const sharePanel = useRef<HTMLElement>(null);
  const [approvedDraft, setApprovedDraft] = useState<string | null>(null);
  const [draftOverride, setDraftOverride] = useState<{ key: string; text: string } | null>(null);
  const [listenLink, setListenLink] = useState<{ patientId: string; lang: CounselingLanguage; url: string | null; error: string | null } | null>(null);
  const sharingEnabled = isPatientSharingEnabled();
  useEffect(() => {
    if (!sharingEnabled || !shareOpen) return;
    let cancelled = false;
    createListenLink(data.patientId, lang)
      .then(({ url, error }) => {
        if (!cancelled) setListenLink({ patientId: data.patientId, lang, url, error });
      })
      .catch(() => {
        if (!cancelled) setListenLink({ patientId: data.patientId, lang, url: null, error: t("patientDetail.listen.createFailed") });
      });
    return () => { cancelled = true; };
  }, [data.patientId, lang, sharingEnabled, shareOpen, t]);
  const currentLink = listenLink?.patientId === data.patientId && listenLink.lang === lang ? listenLink : null;
  useEffect(() => {
    if (!shareOpen) return;
    sharePanel.current?.scrollIntoView({ block: "nearest" });
    sharePanel.current?.focus({ preventScroll: true });
  }, [shareOpen]);

  const counseling = useMemo(
    () => generateCounseling({ ...data, doctorCustomNote: customNote, audioListenUrl: currentLink?.url ?? null }, lang),
    [data, customNote, lang, currentLink],
  );
  const {
    status: speechStatus, toggle: handlePlayPause, stop: stopSpeech,
    duration: estimatedDuration, currentTime,
  } = useCounsellingSpeech(data.patientId, counseling.speechText, lang, speechRate);
  const isPlaying = speechStatus === "playing" || speechStatus === "paused";
  const isPaused = speechStatus === "paused";

  const recipient = data.phone ? normalizeIndianPhone(data.phone) : null;
  const waChat = recipient ? whatsAppChatLink(recipient) : null;
  const sourceKey = JSON.stringify([data.patientId, recipient, lang, counseling.whatsappMessage]);
  const draft = draftOverride?.key === sourceKey ? draftOverride.text : counseling.whatsappMessage;
  const draftKey = JSON.stringify([sourceKey, draft]);
  const consent = approvedDraft === draftKey;
  const reviewedCopy = copyState?.key === draftKey ? copyState.status : null;
  const plainCopy = copyState?.key === "plain" ? copyState.status : null;
  const linkPending = sharingEnabled && !currentLink;
  const canCopyForWhatsApp = Boolean(waChat && consent && draft.trim() && !linkPending);
  const canOpenWhatsApp = canCopyForWhatsApp && reviewedCopy === "copied";

  const resetCopy = () => {
    copyAttempt.current++;
    setCopyState(null);
  };

  const resetReview = () => {
    setApprovedDraft(null);
    setDraftOverride(null);
    resetCopy();
  };

  const copyCounsellingText = async (message: string, key = "plain") => {
    if (copyPending.current) return;
    copyPending.current = true;
    const attempt = ++copyAttempt.current;
    setCopyState({ key, status: "copying" });
    try {
      await navigator.clipboard.writeText(message);
      if (copyAttempt.current === attempt) setCopyState({ key, status: "copied" });
    } catch {
      if (copyAttempt.current === attempt) setCopyState({ key, status: "failed" });
    } finally {
      copyPending.current = false;
    }
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const progressPercent = Math.min(100, (currentTime / estimatedDuration) * 100);

  const close = () => {
    stopSpeech();
    onClose();
  };

  const getSectionIcon = (index: number) => {
    switch (index) {
      case 0:
        return <Baby size={18} className="text-[var(--color-primary)]" />;
      case 1:
        return <Pill size={18} className="text-emerald-700" />;
      case 2:
        return <Heartbeat size={18} className="text-sky-700" />;
      case 3:
        return <WarningCircle size={18} className="text-red-600" />;
      default:
        return <CalendarCheck size={18} className="text-[var(--color-charcoal)]" />;
    }
  };

  return (
    <PatientDetailDialog
      label={t("patientDetail.counselor.aria")}
      onClose={close}
      backdropClassName="backdrop:bg-black/65"
    >
      <div className="relative flex max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-background)] shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[linear-gradient(135deg,color-mix(in_srgb,var(--color-pc-lilac)_85%,transparent)_0%,var(--color-surface-1)_100%)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)] text-white shadow-xs">
              <SpeakerHigh size={20} weight="fill" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="text-[15px] font-bold text-[var(--color-foreground)]">
                  {t("patientDetail.counselor.title")}
                </h2>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-[var(--color-primary)]/10 px-2 py-0.5 text-[10px] font-bold text-[var(--color-primary)]">
                  <Sparkle size={10} weight="fill" />
                  {t("patientDetail.counselor.badge")}
                </span>
              </div>
              <p className="text-[11px] text-[var(--color-charcoal)]">
                {data.gaWeeks == null ? data.patientName : t("patientDetail.counselor.subtitle", { name: data.patientName, weeks: data.gaWeeks })}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label={t("common.close")}
            onClick={close}
            className="rounded-lg p-1.5 text-[var(--color-charcoal)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-foreground)] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-5 sm:px-6">
          {/* Language Selector Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
            <span className="text-[12px] font-semibold text-[var(--color-charcoal)]">
              {t("patientDetail.counselor.chooseLang")}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {COUNSELING_LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  aria-pressed={lang === l.code}
                  onClick={() => {
                    if (lang === l.code) return;
                    stopSpeech();
                    setLang(l.code);
                    setListenLink(null);
                    resetReview();
                  }}
                  className={`px-3 py-1.5 text-[12px] rounded-lg font-semibold transition-all cursor-pointer ${
                    lang === l.code
                      ? "bg-[var(--color-primary)] text-white shadow-xs"
                      : "bg-[var(--color-surface-1)] text-[var(--color-charcoal)] hover:bg-[var(--color-surface-2)] border border-[var(--color-border)]"
                  }`}
                >
                  <span>{l.nativeLabel}</span>
                  {locale === "en" && <span className="ml-1 text-[10px] opacity-75 font-normal">({l.label})</span>}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Voice Player Card */}
          <div className="rounded-xl border border-[var(--color-border-strong)] bg-[linear-gradient(180deg,var(--color-surface-1)_0%,var(--color-background)_100%)] p-4 shadow-xs">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handlePlayPause}
                  disabled={speechStatus === "loading"}
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white shadow-md transition-transform active:scale-95 cursor-pointer ${
                    isPlaying && !isPaused
                      ? "bg-amber-600 hover:bg-amber-700"
                      : "bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)]"
                  }`}
                  title={isPlaying && !isPaused ? t("patientDetail.counselor.pause") : t("patientDetail.counselor.play")}
                  aria-label={isPlaying && !isPaused ? t("patientDetail.counselor.pause") : t("patientDetail.counselor.play")}
                >
                  {isPlaying && !isPaused ? (
                    <Pause size={20} weight="fill" />
                  ) : (
                    <Play size={20} weight="fill" className="ml-0.5" />
                  )}
                </button>

                <div>
                  <div className="flex items-center gap-2">
                    <span role="status" className="text-[13px] font-bold text-[var(--color-foreground)]">
                      {speechStatus === "loading" ? t("patientDetail.counselor.loadingAudio") : isPlaying && !isPaused ? t("patientDetail.counselor.speaking") : isPaused ? t("patientDetail.counselor.paused") : t("patientDetail.counselor.preview")}
                    </span>
                    <span className="rounded bg-[var(--color-primary)]/10 px-1.5 py-0.2 text-[10px] font-semibold text-[var(--color-primary)]">
                      {counseling.nativeLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--color-charcoal)]">
                    {t("patientDetail.counselor.tone", { time: formatTimer(currentTime), duration: formatTimer(estimatedDuration) })}
                  </p>
                </div>
              </div>

              {/* Soundwave Animation */}
              <div aria-hidden="true" className="hidden h-7 items-center gap-1 px-2 sm:flex">
                {[40, 75, 55, 90, 60, 85, 45, 95, 70, 50, 80, 65].map((height, i) => (
                  <div
                    key={i}
                    className={`w-1 rounded-full bg-[var(--color-primary)] transition-all duration-200 ${
                      isPlaying && !isPaused ? "opacity-90 animate-pulse" : "opacity-30"
                    }`}
                    style={{
                      height: isPlaying && !isPaused ? `${Math.max(20, (height * (i % 2 === 0 ? 1 : 0.7)))}%` : "25%",
                      animationDelay: `${i * 70}ms`,
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-[var(--color-surface-2)] h-1.5 rounded-full overflow-hidden mb-3">
              <div
                className="bg-[var(--color-primary)] h-full transition-all duration-300 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Playback Controls (Speed + Reset) */}
            <div className="flex items-center justify-between text-[11px] text-[var(--color-charcoal)] pt-1 border-t border-[var(--color-border)]/60">
              <div className="flex items-center gap-1.5">
                <span>{t("patientDetail.counselor.speed")}</span>
                {[
                  { rate: 0.82, label: t("patientDetail.counselor.speedSlow") },
                  { rate: 0.95, label: t("patientDetail.counselor.speedNormal") },
                  { rate: 1.15, label: t("patientDetail.counselor.speedFast") },
                ].map((s) => (
                  <button
                    key={s.rate}
                    type="button"
                    onClick={() => {
                      stopSpeech();
                      setSpeechRate(s.rate);
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] font-medium transition cursor-pointer ${
                      speechRate === s.rate
                        ? "bg-[var(--color-primary)] text-white font-bold"
                        : "bg-[var(--color-surface-2)] hover:bg-[var(--color-border)] text-[var(--color-charcoal)]"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {(isPlaying || speechStatus === "loading") && (
                <button
                  type="button"
                  onClick={stopSpeech}
                  className="flex items-center gap-1 text-[var(--color-charcoal)] hover:text-red-600 transition cursor-pointer"
                >
                  <ArrowCounterClockwise size={12} />
                  <span>{t("patientDetail.counselor.stop")}</span>
                </button>
              )}
            </div>
            {speechStatus === "error" && <p role="alert" className="mt-2 text-[12px] text-[var(--color-charcoal)]">{t("patientDetail.counselor.ttsUnsupported")}</p>}
          </div>

          {/* Structured Clinical Counseling Sections */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[12px] font-bold uppercase tracking-wider text-[var(--color-charcoal)]">
                {t("patientDetail.counselor.overview")}
              </h3>
              <span className="text-[11px] text-[var(--color-charcoal)]">
                {t("patientDetail.counselor.guidelines")}
              </span>
            </div>

            <div className="grid gap-2.5">
              {counseling.sections.map((section, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-3.5 hover:border-[var(--color-border-strong)] transition-colors shadow-2xs"
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="shrink-0">{getSectionIcon(idx)}</span>
                    <h4 className="text-[13px] font-bold text-[var(--color-foreground)]">
                      {section.title}
                    </h4>
                  </div>
                  <p className="text-[12px] leading-relaxed text-[var(--color-charcoal)] whitespace-pre-line pl-6">
                    {section.content}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Optional Doctor Note Field */}
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-1)] p-3 space-y-1.5">
            <label htmlFor="doctor-note" className="flex justify-between gap-2 text-[11px] font-bold text-[var(--color-foreground)]">
              <span>{t("patientDetail.counselor.noteLabel")}</span>
              <span className="font-normal text-[var(--color-charcoal)]">{customNote.length} / 2000</span>
            </label>
            <input
              id="doctor-note"
              type="text"
              placeholder={t("patientDetail.counselor.notePlaceholder")}
              maxLength={2000}
              value={customNote}
              onChange={(e) => {
                stopSpeech();
                setCustomNote(e.target.value);
                resetReview();
              }}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-1.5 text-[12px] text-[var(--color-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] placeholder:text-[var(--color-charcoal)]/50"
            />
          </div>

          {shareOpen && (
            <section ref={sharePanel} tabIndex={-1} id="counselling-share-review" aria-labelledby="counselling-share-heading" className="space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-1)] p-4">
              <h3 id="counselling-share-heading" className="text-sm font-semibold">{t("patientDetail.counselor.reviewWa")}</h3>
              <p className="text-xs text-[var(--color-charcoal)]">
                {recipient ? t("patientDetail.counselor.waRecipient", { phone: `+${recipient}` }) : t("patientDetail.counselor.waNoPhone")}
              </p>
              {linkPending && <p role="status" className="text-xs text-[var(--color-charcoal)]">{t("patientDetail.counselor.preparing")}</p>}
              {currentLink?.error && <p role="status" className="text-xs text-[var(--color-charcoal)]">{currentLink.error}</p>}
              <label className="block space-y-1.5 text-xs font-medium">
                <span>{t("patientDetail.counselor.waMessage")}</span>
                <textarea
                  className="block w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] p-2.5"
                  rows={5}
                  lang={lang}
                  value={draft}
                  onChange={(event) => {
                    setDraftOverride({ key: sourceKey, text: event.target.value });
                    setApprovedDraft(null);
                    resetCopy();
                  }}
                />
              </label>
              {waChat && (
                <>
                  <label className="flex items-start gap-2 text-xs">
                    <input type="checkbox" className="mt-0.5 accent-[var(--color-primary)]" checked={consent} onChange={(event) => {
                      setApprovedDraft(event.target.checked ? draftKey : null);
                      resetCopy();
                    }} disabled={linkPending} />
                    <span>{t("patientDetail.counselor.waConsent")}</span>
                  </label>
                  <p className="text-xs text-[var(--color-charcoal)]">{t("patientDetail.counselor.waPaste")}</p>
                  {reviewedCopy === "failed" && <p role="alert" className="text-xs text-red-600">{t("patientDetail.counselor.copyFailed")}</p>}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={!canCopyForWhatsApp || copyState?.status === "copying"}
                      onClick={() => void copyCounsellingText(draft, draftKey)}
                      className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-xs font-semibold disabled:opacity-50"
                    >
                      {t(reviewedCopy === "copied" ? "patientDetail.counselor.copied" : "patientDetail.counselor.copyWaMessage")}
                    </button>
                    {canCopyForWhatsApp && reviewedCopy === "failed" && (
                      <button type="button" onClick={() => setCopyState({ key: draftKey, status: "copied" })} className="text-xs font-semibold underline">
                        {t("patientDetail.counselor.waManualCopy")}
                      </button>
                    )}
                    {canOpenWhatsApp ? (
                      <a href={waChat} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800">
                        {t("patientDetail.counselor.openWa")}
                      </a>
                    ) : (
                      <button type="button" disabled className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white opacity-50">{t("patientDetail.counselor.openWa")}</button>
                    )}
                  </div>
                </>
              )}
            </section>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-[var(--color-border)] bg-[var(--color-surface-1)] px-5 py-3.5">
          <button
            type="button"
            disabled={copyState?.status === "copying"}
            onClick={() => void copyCounsellingText(generateCounseling({ ...data, doctorCustomNote: customNote, audioListenUrl: null }, lang).whatsappMessage)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-1.5 text-[12px] font-medium text-[var(--color-charcoal)] hover:border-[var(--color-foreground)] transition cursor-pointer"
          >
            {plainCopy === "copied" ? (
              <>
                <Check size={14} className="text-emerald-600" weight="bold" />
                <span className="text-emerald-700 font-semibold">{t("patientDetail.counselor.copied")}</span>
              </>
            ) : (
              <>
                <Copy size={14} />
                <span>{t("patientDetail.counselor.copyText")}</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2">
            {plainCopy === "failed" && <span role="alert" className="text-[11px] text-red-600">{t("patientDetail.counselor.copyFailed")}</span>}
            <button
              type="button"
              aria-expanded={shareOpen}
              aria-controls="counselling-share-review"
              onClick={() => {
                if (!shareOpen) setListenLink(null);
                resetReview();
                setShareOpen(!shareOpen);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 text-white px-4 py-2 text-[12px] font-semibold hover:bg-emerald-800 transition shadow-xs"
            >
              <WhatsappLogo size={16} weight="fill" />
              <span>{t("patientDetail.counselor.sendWa")}</span>
            </button>
          </div>
        </div>
      </div>
    </PatientDetailDialog>
  );
}
