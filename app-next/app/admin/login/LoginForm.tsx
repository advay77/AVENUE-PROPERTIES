"use client";

import { useActionState } from "react";
import { login } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, null as { error?: string } | null);
  return (
    <form action={action} className="adm-form">
      <label className="adm-field">
        <span>Password</span>
        <input name="password" type="password" autoComplete="current-password" required autoFocus />
      </label>
      {state?.error ? <p className="adm-alert adm-alert--err">{state.error}</p> : null}
      <button className="adm-btn adm-btn--primary" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
