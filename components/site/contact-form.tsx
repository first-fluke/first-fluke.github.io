"use client";

import * as React from "react";
import { flattenError } from "zod/mini";
import Script from "next/script";
import Link from "next/link";
import * as motion from "motion/react-m";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createContactFormSchema } from "@/lib/contact/schema";
import { ACTIVE_PRODUCT_IDS, type ActiveProductId } from "@/lib/contact/products";
import { useI18n } from "@/lib/i18n/use-i18n";
import { localizedPath } from "@/lib/i18n/locale-routing";

type Status = "idle" | "submitting" | "success" | "error";
type FieldErrors = Partial<
  Record<"email" | "message" | "agree" | "product", string>
>;
type ServerErrorKind = "rate_limit" | "send_failed";

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();

type Turnstile = {
  render(element: HTMLElement, options: {
    sitekey: string;
    callback: (token: string) => void;
    "expired-callback": () => void;
    "error-callback": () => void;
    size: "flexible";
  }): string;
  remove(id: string): void;
};

function Challenge({ sitekey, onToken, onError }: {
  sitekey: string;
  onToken: (token: string) => void;
  onError: () => void;
}) {
  const container = React.useRef<HTMLDivElement>(null);
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    if (!ready || !container.current) return;
    const api = (window as Window & { turnstile?: Turnstile }).turnstile;
    if (!api) return onError();
    const id = api.render(container.current, {
      sitekey,
      size: "flexible",
      callback: onToken,
      "expired-callback": () => onToken(""),
      "error-callback": onError,
    });
    return () => api.remove(id);
  }, [ready, sitekey, onToken, onError]);
  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setReady(true)}
        onError={onError}
      />
      <div ref={container} />
    </>
  );
}

export function ContactForm() {
  const { locale, t } = useI18n();
  const schema = React.useMemo(
    () => createContactFormSchema(t.contact.validation),
    [t],
  );
  const [product, setProduct] = React.useState<ActiveProductId | "">("build");
  const [email, setEmail] = React.useState("");
  const [emailTouched, setEmailTouched] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const [agree, setAgree] = React.useState(false);
  const [hp, setHp] = React.useState("");
  const [status, setStatus] = React.useState<Status>("idle");
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [serverError, setServerError] = React.useState<ServerErrorKind | null>(
    null,
  );

  // When the form became usable; submit sends the elapsed time (bot screen).
  const shownAt = React.useRef(0);
  React.useEffect(() => {
    shownAt.current = Date.now();
  }, []);

  const [token, setToken] = React.useState("");
  const [challenge, setChallenge] = React.useState(0);
  const challengeFailed = React.useCallback(() => {
    setToken("");
    setServerError("send_failed");
  }, []);

  const validateEmail = React.useCallback(
    (value: string): string | undefined => {
      const trimmed = value.trim();
      if (!trimmed) return undefined;
      const result = schema.shape.email.safeParse(trimmed);
      return result.success ? undefined : result.error.issues[0]?.message;
    },
    [schema],
  );

  const isSubmitting = status === "submitting";
  const isDisabled = !agree || !product || isSubmitting || Boolean(siteKey && !token);
  // 구축 문의 first (preselected), then the products by name, then 기타.
  const inquiryTypeIds = React.useMemo<ActiveProductId[]>(() => {
    const byName = ACTIVE_PRODUCT_IDS.filter((id) => id !== "build" && id !== "etc");
    byName.sort((a, b) => {
      const labelA = t.contact.productOptions[a] ?? a;
      const labelB = t.contact.productOptions[b] ?? b;
      return labelA.localeCompare(labelB);
    });
    return ["build", ...byName, "etc"];
  }, [t.contact.productOptions]);
  const isFormValid = React.useMemo(
    () => schema.safeParse({ email, message, agree, product, _hp: hp }).success,
    [schema, email, message, agree, product, hp],
  );
  const shouldPulse = isFormValid && !isDisabled;

  const fieldStagger = {
    hidden: {},
    show: { transition: { staggerChildren: 0.07, delayChildren: 0.02 } },
  };
  const fieldItem = {
    hidden: { opacity: 0, y: 12 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
    },
  };

  function resetForm() {
    setProduct("build");
    setEmail("");
    setEmailTouched(false);
    setMessage("");
    setAgree(false);
    setHp("");
    setErrors({});
    setServerError(null);
    setStatus("idle");
    shownAt.current = Date.now();
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isDisabled) return;
    setServerError(null);

    const parsed = schema.safeParse({
      email,
      message,
      agree,
      product,
      turnstileToken: token || undefined,
      _hp: hp,
      _t: shownAt.current ? Date.now() - shownAt.current : undefined,
    });

    if (!parsed.success) {
      const fieldErrors = flattenError(parsed.error).fieldErrors;
      setErrors({
        email: fieldErrors.email?.[0],
        message: fieldErrors.message?.[0],
        agree: fieldErrors.agree?.[0],
        product: fieldErrors.product?.[0],
      });
      return;
    }

    setErrors({});
    setStatus("submitting");

    try {
      const endpoint = process.env.NEXT_PUBLIC_CONTACT_API_URL;
      if (!endpoint) {
        throw new Error("NEXT_PUBLIC_CONTACT_API_URL is required");
      }
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? "send_failed");
      }
      setToken("");
      setStatus("success");
    } catch (err) {
      setToken("");
      setChallenge((n) => n + 1);
      setStatus("error");
      setServerError(
        err instanceof Error && err.message === "rate_limit"
          ? "rate_limit"
          : "send_failed",
      );
    }
  }

  if (status === "success") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl border border-[var(--color-border)] bg-white p-8 text-center shadow-[var(--shadow-card)]"
      >
        <p className="text-lg font-semibold text-[var(--color-primary)]">
          {t.contact.successTitle}
        </p>
        <p className="mt-2 text-[var(--color-fg-muted)]">
          {t.contact.successBody}
        </p>
        <div className="mt-6 flex justify-center" data-form-actions>
          <Button
            type="button"
            variant="secondary"
            size="lg"
            onClick={resetForm}
          >
            {t.contact.successReset}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <motion.form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-5"
      variants={fieldStagger}
      initial={false}
      whileInView="show"
      viewport={{ once: true, amount: 0.2 }}
    >
      {serverError && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {serverError === "rate_limit"
            ? t.contact.errorRateLimited
            : t.contact.errorSendFailed}
        </div>
      )}

      <motion.div variants={fieldItem} className="flex flex-col gap-2">
        <label
          htmlFor="contact-product"
          className="text-sm font-medium text-[var(--color-fg)]"
        >
          {t.contact.productLabel}
        </label>
        <Select
          value={product}
          onValueChange={(v) => setProduct(v as ActiveProductId)}
        >
          <SelectTrigger
            id="contact-product"
            className="w-full rounded-xl border-[var(--color-border)] bg-white px-4 text-[15px] text-[var(--color-fg)] transition-[border-color,box-shadow] duration-200 ease-out hover:border-[var(--color-primary)]/40 focus-visible:border-[var(--color-primary)] focus-visible:ring-4 focus-visible:ring-[var(--color-primary)]/15 aria-invalid:border-red-500 data-[size=default]:h-12 data-placeholder:text-[var(--color-fg-muted)]"
            aria-invalid={Boolean(errors.product)}
            aria-describedby={
              errors.product ? "contact-product-error" : undefined
            }
          >
            <SelectValue placeholder={t.contact.productPlaceholder} />
          </SelectTrigger>
          <SelectContent>
            {inquiryTypeIds.map((id) => (
              <SelectItem key={id} value={id}>
                {t.contact.productOptions[id]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.product && (
          <p
            id="contact-product-error"
            className="text-sm text-red-600"
            role="alert"
          >
            {errors.product}
          </p>
        )}
      </motion.div>

      <motion.div variants={fieldItem} className="flex flex-col gap-2">
        <label
          htmlFor="contact-email"
          className="text-sm font-medium text-[var(--color-fg)]"
        >
          {t.contact.emailLabel}
        </label>
        <Input
          id="contact-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => {
            const next = e.target.value;
            setEmail(next);
            if (emailTouched) {
              setErrors((prev) => ({ ...prev, email: validateEmail(next) }));
            } else if (errors.email) {
              setErrors((prev) => ({ ...prev, email: undefined }));
            }
          }}
          onBlur={() => {
            setEmailTouched(true);
            setErrors((prev) => ({ ...prev, email: validateEmail(email) }));
          }}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "contact-email-error" : undefined}
          required
        />
        {errors.email && (
          <p
            id="contact-email-error"
            className="text-sm text-red-600"
            role="alert"
          >
            {errors.email}
          </p>
        )}
      </motion.div>

      <motion.div variants={fieldItem} className="flex flex-col gap-2">
        <label
          htmlFor="contact-message"
          className="text-sm font-medium text-[var(--color-fg)]"
        >
          {t.contact.messageLabel}
        </label>
        <Textarea
          id="contact-message"
          placeholder={t.contact.messagePlaceholder}
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={
            errors.message ? "contact-message-error" : undefined
          }
          required
        />
        {errors.message && (
          <p
            id="contact-message-error"
            className="text-sm text-red-600"
            role="alert"
          >
            {errors.message}
          </p>
        )}
      </motion.div>

      {/* Honeypot — hidden from users, bots fill it */}
      <input
        type="text"
        name="_hp"
        tabIndex={-1}
        autoComplete="off"
        value={hp}
        onChange={(e) => setHp(e.target.value)}
        aria-hidden
        className="absolute left-[-9999px] h-0 w-0 opacity-0"
      />

      <motion.div variants={fieldItem} className="flex flex-col gap-2">
        <Checkbox
          checked={agree}
          onChange={(e) => setAgree(e.target.checked)}
          aria-invalid={Boolean(errors.agree)}
          label={
            <span className="text-sm text-[var(--color-fg-muted)]">
              {t.contact.agreePrefix}{" "}
              <Link
                href={localizedPath(locale, "/privacy")}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[var(--color-primary)] underline-offset-2 hover:underline"
              >
                {t.contact.agreeLink}
              </Link>
            </span>
          }
        />
        {errors.agree && (
          <p className="text-sm text-red-600" role="alert">
            {errors.agree}
          </p>
        )}
      </motion.div>

      {siteKey && (
        <Challenge key={challenge} sitekey={siteKey} onToken={setToken} onError={challengeFailed} />
      )}

      <motion.div variants={fieldItem} className="self-end" data-form-actions>
        <motion.div
          animate={
            shouldPulse
              ? {
                  boxShadow: [
                    "0 0 0 0 rgba(15,84,64,0.0)",
                    "0 0 0 10px rgba(15,84,64,0.18)",
                    "0 0 0 0 rgba(15,84,64,0.0)",
                  ],
                }
              : { boxShadow: "0 0 0 0 rgba(15,84,64,0.0)" }
          }
          transition={
            shouldPulse
              ? { duration: 1.6, repeat: Infinity, ease: "easeOut" }
              : { duration: 0.2 }
          }
          style={{ borderRadius: 9999 }}
        >
          <Button
            type="submit"
            size="lg"
            disabled={isDisabled}
            aria-disabled={isDisabled}
          >
            {isSubmitting ? t.contact.submitBusy : t.contact.submitIdle}
          </Button>
        </motion.div>
      </motion.div>
    </motion.form>
  );
}
