import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Badge, Card, Field, PageHeader, inputCls } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { getSecrets } from "@/lib/payments";
import { getBaseUrl } from "@/lib/tenant";
import { savePaymentsAction } from "../../actions";

export default async function PaymentsAdmin() {
  const { tenant } = await requireAdmin(["OWNER"]);
  const secrets = await getSecrets(tenant.id);
  const base = await getBaseUrl();
  const saved = (v?: string) => (v ? `Saved · ends …${v.slice(-4)} (leave blank to keep)` : "Not set");

  return (
    <>
      <PageHeader title="Payments" subtitle="Each restaurant uses its own merchant account. Keys are encrypted (AES-256-GCM) and never shown again." />
      <ActionForm action={savePaymentsAction} className="max-w-3xl space-y-6">
        <Card title="Online gateway">
          <Field label="Active provider">
            <select name="provider" defaultValue={tenant.paymentProvider} className={inputCls}>
              <option value="none">None — cash / card on arrival only</option>
              <option value="tap">Tap Payments (Qatar, UAE, KSA, Kuwait, Bahrain, Oman)</option>
              <option value="stripe">Stripe (UAE, UK, EU, US, India…)</option>
            </select>
          </Field>
          <p className="text-xs text-stone-500">
            Status: {tenant.paymentProvider === "none" ? <Badge>offline only</Badge> : <Badge tone="green">{tenant.paymentProvider} active</Badge>}
          </p>
        </Card>

        <Card title="Tap Payments" description="Cards, Apple Pay, NAPS, KNET, mada, Benefit. Get keys at tap.company → goSell dashboard.">
          <Field label="Secret key" hint={saved(secrets.tap?.secretKey)}>
            <input name="tapSecretKey" type="password" autoComplete="off" placeholder="sk_live_…" className={inputCls} />
          </Field>
          <p className="text-xs text-stone-500">Webhook (set automatically per charge): <code className="rounded bg-stone-100 px-1">{base}/api/webhooks/tap/{tenant.id}</code></p>
        </Card>

        <Card title="Stripe" description="Cards, Apple Pay, Google Pay.">
          <Field label="Secret key" hint={saved(secrets.stripe?.secretKey)}>
            <input name="stripeSecretKey" type="password" autoComplete="off" placeholder="sk_live_…" className={inputCls} />
          </Field>
          <Field label="Webhook signing secret" hint={saved(secrets.stripe?.webhookSecret)}>
            <input name="stripeWebhookSecret" type="password" autoComplete="off" placeholder="whsec_…" className={inputCls} />
          </Field>
          <p className="text-xs text-stone-500">
            In Stripe → Developers → Webhooks add <code className="rounded bg-stone-100 px-1">{base}/api/webhooks/stripe/{tenant.id}</code> for <code>checkout.session.completed</code> and <code>checkout.session.async_payment_succeeded</code>.
          </p>
        </Card>
        <SubmitButton>Save payment settings</SubmitButton>
      </ActionForm>
    </>
  );
}
