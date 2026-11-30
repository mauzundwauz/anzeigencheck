"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Send } from "lucide-react";

/**
 * Contact form without a backend: it opens the visitor's mail program with
 * subject and text filled in. Nothing is sent to or stored by us.
 */
export function ContactForm({ email }: { email: string | null }) {
  const t = useTranslations("contactPage");
  const [name, setName] = useState("");
  const [topic, setTopic] = useState("");
  const [message, setMessage] = useState("");
  const topics = [t("topicQuestion"), t("topicFeedback"), t("topicScam"), t("topicPro"), t("topicOther")];
  const ready = email !== null && topic !== "" && message.trim() !== "";

  return (
    <form
      className="card rounded-2xl p-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready || !email) return;
        const body = name.trim() ? `${message}\n\n${name.trim()}` : message;
        window.location.href = `mailto:${email}?subject=${encodeURIComponent(`Anzeigenlupe: ${topic}`)}&body=${encodeURIComponent(body)}`;
      }}
    >
      <label className="block font-display text-[11.5px] font-bold" htmlFor="c-name">{t("name")}</label>
      <input id="c-name" className="field mt-1.5 rounded-lg py-2.5" placeholder={t("namePlaceholder")} value={name} onChange={(e) => setName(e.target.value)} />

      <label className="mt-4 block font-display text-[11.5px] font-bold" htmlFor="c-topic">{t("topic")} *</label>
      <select id="c-topic" className="field mt-1.5 rounded-lg py-2.5" required value={topic} onChange={(e) => setTopic(e.target.value)}>
        <option value="" disabled>{t("topicPlaceholder")}</option>
        {topics.map((x) => <option key={x} value={x}>{x}</option>)}
      </select>

      <label className="mt-4 block font-display text-[11.5px] font-bold" htmlFor="c-msg">{t("message")} *</label>
      <textarea id="c-msg" className="field mt-1.5 min-h-32 rounded-lg" required placeholder={t("messagePlaceholder")} value={message} onChange={(e) => setMessage(e.target.value)} />

      <button type="submit" className="btn btn-primary mt-5 w-full rounded-xl py-3.5 font-display text-[13px]" disabled={!ready} aria-disabled={!ready}>
        <Send className="size-4" aria-hidden /> {t("send")}
      </button>
      <p className="mt-3 text-[10.5px] leading-snug text-muted">{email ? t("mailHint") : t("noEmail")}</p>
    </form>
  );
}
