import { adminSetupProblem } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const problem = adminSetupProblem();
  return (
    <main className="adm-login">
      <div className="adm-login-card">
        <img src="/logo.png" alt="" width={56} height={56} />
        <h1>Avenue Properties</h1>
        <p className="adm-muted">Admin panel — staff only</p>
        {!problem ? (
          <LoginForm />
        ) : (
          <p className="adm-alert adm-alert--err">
            {problem}
          </p>
        )}
      </div>
    </main>
  );
}
