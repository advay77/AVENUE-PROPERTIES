import { alertChannels, setAlertOverrides } from "@/lib/alerts";
import { readSettings } from "@/lib/data";
import { saveAlerts, sendTestAlert } from "../../actions";
import { Flash } from "../Flash";

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function AlertsPage({ searchParams }: { searchParams: SP }) {
  const s = await readSettings();
  setAlertOverrides({ callmebotPhone: s.callmebotPhone, callmebotKey: s.callmebotKey });
  const ch = alertChannels();
  return (
    <>
      <h1 className="adm-h1">WhatsApp alerts</h1>
      <Flash searchParams={searchParams} />
      <section className="adm-card">
        <h2>Currently sending to</h2>
        {ch.callmebot ? <p>WhatsApp (CallMeBot): <strong>{ch.callmebot}</strong></p> : <p className="adm-alert adm-alert--err">No WhatsApp number is set up yet — add one below.</p>}
        {ch.whatsappCloud ? <p>WhatsApp Cloud API (Meta): <strong>on</strong></p> : null}
        {ch.telegram ? <p>Telegram: <strong>on</strong></p> : null}
        {ch.discord ? <p>Discord: <strong>on</strong></p> : null}
        {ch.email ? <p>Email (Web3Forms): <strong>on</strong></p> : null}
        <form action={sendTestAlert}><button className="adm-btn adm-btn--primary">Send a test alert</button></form>
      </section>
      <form action={saveAlerts} className="adm-form adm-card">
        <h2>What to send</h2>
        <label className="adm-check-row"><input type="checkbox" name="visitAlerts" defaultChecked={s.visitAlerts} /> Someone opens the website</label>
        <label className="adm-check-row"><input type="checkbox" name="enquiryAlerts" defaultChecked={s.enquiryAlerts} /> Someone submits an enquiry form</label>
        <p className="adm-muted">Visits and enquiries are always saved in this panel, even with alerts off.</p>

        <h2>WhatsApp number (CallMeBot)</h2>
        <p className="adm-muted">
          The number must first activate CallMeBot: from that WhatsApp, send <code>I allow callmebot to send me messages</code> to the number shown on callmebot.com (Free WhatsApp API page). The reply contains the API key.
          Leave both empty to use the number set in Vercel.
        </p>
        <div className="adm-cols">
          <label className="adm-field">
            <span>WhatsApp number with country code</span>
            <input name="callmebotPhone" inputMode="numeric" defaultValue={s.callmebotPhone} placeholder="e.g. 917011966691" />
          </label>
          <label className="adm-field">
            <span>CallMeBot API key {s.callmebotKey ? "(saved — leave empty to keep)" : ""}</span>
            <input name="callmebotKey" type="password" autoComplete="off" placeholder={s.callmebotKey ? "••••••" : "e.g. 123456"} />
          </label>
        </div>
        <button className="adm-btn adm-btn--primary">Save alert settings</button>
      </form>
    </>
  );
}
