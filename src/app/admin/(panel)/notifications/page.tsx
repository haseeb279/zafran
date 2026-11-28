import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Badge, Card, Field, PageHeader, Toggle, inputCls } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { getSecrets } from "@/lib/secrets";
import { saveNotificationsAction, testNotificationAction } from "../../actions";

export default async function Notifications() {
  const { tenant } = await requireAdmin(["OWNER"]);
  const n = tenant.settings.notify;
  const s = await getSecrets(tenant.id);
  const waReady = Boolean(s.whatsapp?.accessToken && s.whatsapp.phoneNumberId);
  const saved = (v?: string) => (v ? `Saved · …${v.slice(-4)} (leave blank to keep)` : "Not set");

  return (
    <>
      <PageHeader title="Notifications" subtitle="Ready to connect whenever you are — ordering works normally until then." />
      <div className="grid max-w-5xl gap-6">
        <ActionForm action={saveNotificationsAction} className="space-y-6">
          <Card title="WhatsApp Business (Cloud API)" description="New-order alerts to staff, order-status updates to guests, and loyalty login codes.">
            <div className="flex items-center gap-2 text-sm">
              Status: {waReady && n.whatsappEnabled ? <Badge tone="green">connected</Badge> : waReady ? <Badge tone="amber">credentials saved · disabled</Badge> : <Badge>not connected</Badge>}
            </div>
            <Toggle name="whatsappEnabled" label="Send WhatsApp messages" defaultChecked={n.whatsappEnabled} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone number ID" hint={saved(s.whatsapp?.phoneNumberId)}><input name="waPhoneId" autoComplete="off" className={inputCls} /></Field>
              <Field label="Permanent access token" hint={saved(s.whatsapp?.accessToken)}><input name="waToken" type="password" autoComplete="off" className={inputCls} /></Field>
            </div>
            <Field label="Staff numbers for new-order alerts" hint="One per line, international format, e.g. +974 5555 1234">
              <textarea name="staffNumbers" rows={3} defaultValue={n.staffNumbers.join("\n")} dir="ltr" className={inputCls} />
            </Field>
            <Toggle name="notifyCustomers" label="Message guests when their order status changes" hint="Delivery & pickup only — dine-in guests aren't messaged" defaultChecked={n.notifyCustomers} />
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="New-order template"><input name="newOrderTemplate" defaultValue={n.newOrderTemplate} className={`${inputCls} font-mono`} /></Field>
              <Field label="Status template"><input name="statusTemplate" defaultValue={n.statusTemplate} className={`${inputCls} font-mono`} /></Field>
              <Field label="Template language"><input name="templateLanguage" defaultValue={n.templateLanguage} className={`${inputCls} font-mono`} /></Field>
            </div>
            <details className="rounded-xl bg-stone-50 p-4 text-xs text-stone-600">
              <summary className="cursor-pointer font-medium text-stone-800">How to connect (≈ 30 minutes, once per restaurant)</summary>
              <ol className="mt-3 list-decimal space-y-1.5 ps-5">
                <li>Create a Meta Business account and add the WhatsApp product at developers.facebook.com.</li>
                <li>Add and verify the restaurant&apos;s business phone number; copy its <b>Phone number ID</b>.</li>
                <li>Create a System User with <code>whatsapp_business_messaging</code> permission and generate a permanent token.</li>
                <li>
                  In WhatsApp Manager → Message templates, create (category <i>Utility</i>):
                  <br /><code>new_order_alert</code>: “New order #{"{{1}}"} · {"{{2}}"} · {"{{3}}"} · {"{{4}}"}”
                  <br /><code>order_status_update</code>: “{"{{1}}"}: your order #{"{{2}}"} is now {"{{3}}"}.”
                  <br /><code>login_code</code> (category <i>Authentication</i>): “{"{{1}}"} is your {"{{2}}"} verification code.”
                </li>
                <li>Paste the ID and token above, enable, save, then send a test.</li>
              </ol>
            </details>
          </Card>

          <Card title="Webhook (Zapier, Make, n8n, POS, your own server)" description="Every event is POSTed as JSON: order.created, order.status, table.waiter, table.bill.">
            <Field label="Webhook URL" hint={s.webhook?.url ? `Current: ${s.webhook.url}` : "Not set"}><input name="webhookUrl" type="url" placeholder="https://hooks.zapier.com/…" className={inputCls} /></Field>
            <Field label="Signing secret (optional)" hint={`Requests carry X-Zafran-Signature = HMAC-SHA256(body). ${saved(s.webhook?.signingSecret)}`}><input name="webhookSecret" type="password" autoComplete="off" className={inputCls} /></Field>
            {s.webhook?.url && <Toggle name="clearWebhook" label="Remove the current webhook" />}
          </Card>
          <SubmitButton>Save notification settings</SubmitButton>
        </ActionForm>

        <Card title="Send a test">
          <ActionForm action={testNotificationAction} className="flex flex-wrap gap-2">
            <input name="to" placeholder="+974 5555 1234" defaultValue={n.staffNumbers[0]} dir="ltr" className={`${inputCls} max-w-xs`} />
            <SubmitButton>Send test</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
