import { circleWorkspaceAvailable, getDb } from "@sottolink/db";
import { LoginForm } from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  let circleAvailable = false;
  try {
    circleAvailable = await circleWorkspaceAvailable(await getDb());
  } catch {
    // Keep the sample sign-in page usable if the check fails.
    circleAvailable = false;
  }
  return <LoginForm circleAvailable={circleAvailable} />;
}
