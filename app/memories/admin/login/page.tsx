import { redirect } from "next/navigation";
import { isAdminAuthenticated, isAdminConfigured } from "@/lib/admin-auth";
import { MemoryShell } from "../../components/MemoryShell";
import { LoginForm } from "./LoginForm";

export default async function AdminLoginPage() {
  if (isAdminConfigured() && (await isAdminAuthenticated())) {
    redirect("/memories/admin");
  }

  return (
    <MemoryShell>
      <section className="mx-auto max-w-xl px-5 py-16">
        <div className="bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#8f4c3a]">
            Admin
          </p>
          <h2 className="mt-3 text-3xl font-semibold">Enter passcode</h2>
          <p className="mt-3 text-sm leading-6 text-[#6c6256]">
            Album creation, editing, publishing, and guest approval are protected.
          </p>
          {!isAdminConfigured() ? (
            <p className="mt-5 border border-[#b85b4c] bg-[#fff4ef] p-4 text-sm leading-6 text-[#8f4c3a]">
              Set MEMORIES_ADMIN_PASSCODE in .env.local before using admin access.
            </p>
          ) : (
            <LoginForm />
          )}
        </div>
      </section>
    </MemoryShell>
  );
}
