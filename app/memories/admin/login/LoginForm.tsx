"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function LoginForm() {
  const router = useRouter();
  const [status, setStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setStatus("");

    const formData = new FormData(event.currentTarget);
    const response = await fetch("/api/admin-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passcode: formData.get("passcode") }),
    });
    const result = await response.json();

    if (!response.ok) {
      setStatus(result.error || "Could not sign in.");
      setSubmitting(false);
      return;
    }

    router.replace("/memories/admin");
    router.refresh();
  }

  return (
    <form className="mt-6 grid gap-4" onSubmit={submit}>
      <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
        Passcode
        <input
          name="passcode"
          type="password"
          required
          className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
        />
      </label>
      <button
        type="submit"
        disabled={submitting}
        className="bg-[#23362c] px-5 py-3 text-sm font-semibold text-white hover:bg-[#8f4c3a] disabled:opacity-60"
      >
        {submitting ? "Checking..." : "Open Admin"}
      </button>
      {status ? <p className="text-sm text-[#8f4c3a]">{status}</p> : null}
    </form>
  );
}
