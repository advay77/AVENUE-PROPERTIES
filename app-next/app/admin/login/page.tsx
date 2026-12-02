import { adminConfigured } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <main className="adm-login">
      <div className="adm-login-card">
        <img src="/logo.png" alt="" width={56} height={56} />
        <h1>Avenue Properties</h1>
        <p className="adm-muted">Admin panel — staff only</p>
        {adminConfigured() ? (
          <LoginForm />
        ) : (
          <p className="adm-alert adm-alert--err">
            The admin password has not been set yet. In Vercel → Settings → Environment Variables add <code>ADMIN_PASSWORD</code> (at least 8 characters), then redeploy.
          </p>
        )}
      </div>
    </main>
  );
}
