import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { inputCls } from "@/components/admin/ui";
import { getTenant } from "@/lib/tenant";
import { loginAction } from "../actions";

export default async function Login() {
  const tenant = await getTenant();
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-stone-950 lg:block">
        <div className="pattern absolute inset-0 opacity-20" style={{ backgroundColor: tenant.theme.primary }} />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/60 to-transparent" />
        <div className="absolute bottom-12 start-12 text-white">
          <p className="text-xs uppercase tracking-[0.3em] text-amber-300/80">Restaurant console</p>
          <p className="mt-3 font-serif text-5xl">{tenant.name}</p>
        </div>
      </div>
      <div className="grid place-items-center p-8">
        <ActionForm action={loginAction} className="w-full max-w-sm space-y-5">
          <div>
            <h1 className="font-serif text-3xl">Sign in</h1>
            <p className="mt-1 text-sm text-stone-500">Manage menu, orders, content and payments.</p>
          </div>
          <input name="email" type="email" required placeholder="Email" autoComplete="username" className={inputCls} />
          <input name="password" type="password" required placeholder="Password" autoComplete="current-password" className={inputCls} />
          <SubmitButton className="w-full">Sign in</SubmitButton>
        </ActionForm>
      </div>
    </div>
  );
}
