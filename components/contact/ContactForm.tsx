"use client";

import { useState, type FormEvent } from "react";

export default function ContactForm({
  email,
}: {
  email: string;
}) {
  const [showEmail, setShowEmail] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setShowEmail(true);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-xl space-y-4 border-y border-line py-5"
    >
      <p className="text-sm text-muted">
        This form does not send or save your message. After you submit, it shows
        the email address so you can contact the site owner directly.
      </p>
      <label className="block">
        <span className="mb-1 block text-[13px] font-medium text-muted">
          Your name
        </span>
        <input
          type="text"
          name="name"
          autoComplete="name"
          className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-ink"
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-[13px] font-medium text-muted">
          Your email
        </span>
        <input
          type="email"
          name="email"
          autoComplete="email"
          className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-ink"
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-[13px] font-medium text-muted">
          Message
        </span>
        <textarea
          name="message"
          rows={4}
          className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-ink"
        />
      </label>
      <button
        type="submit"
        className="rounded-full border border-ink bg-surface px-6 py-3 font-medium hover:border-accent hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      >
        Show contact email
      </button>
      {showEmail && (
        <p role="status" className="text-sm">
          Nothing was sent. Email{" "}
          <a
            href={`mailto:${email}`}
            className="text-accent underline underline-offset-2"
          >
            {email}
          </a>
          .
        </p>
      )}
    </form>
  );
}
