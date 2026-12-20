import type { Metadata } from "next";
import { headers } from "next/headers";
import { isAdmin } from "@/lib/auth";
import { getGuests } from "@/lib/guests";
import { responses } from "@/lib/responses";
import { Notice } from "../notice";
import { Dashboard } from "./dashboard";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "RSVP Admin" };

export default async function AdminPage() {
  if (!(await isAdmin())) {
    return (
      <Notice title="Family sign in">
        <LoginForm />
      </Notice>
    );
  }

  const [guests, allResponses, requestHeaders] = await Promise.all([
    getGuests(),
    responses.all(),
    headers(),
  ]);
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const proto = requestHeaders.get("x-forwarded-proto") ?? "https";

  return <Dashboard guests={guests} responses={allResponses} origin={`${proto}://${host}`} />;
}
