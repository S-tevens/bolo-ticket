import { Link } from "react-router-dom";

export default function TryDemoPage() {
  return (
    <main className="secondary-page guide-page min-h-screen bg-slate-100 px-4 py-10 text-rail-900">
      <div className="mx-auto max-w-2xl rounded-2xl bg-white p-6 shadow-sm sm:p-10">
        <h1 className="text-3xl font-extrabold">Try a booking with Bolo Ticket</h1>
        <p className="mt-3 text-lg">See how the kiosk resolves a station name and lets you change your journey before payment.</p>
        <Link to="/kiosk" className="mt-5 inline-flex min-h-12 items-center rounded-xl bg-rail-900 px-5 font-bold text-white">Open the kiosk</Link>
        <ol className="mt-6 list-decimal space-y-4 pl-6 text-lg">
          <li>Choose English and tap the microphone. After the prompt, say <strong>“Two adults to Patna, General, today.”</strong></li>
          <li>When the kiosk asks which station, say <strong>“Patliputra Junction.”</strong></li>
          <li>At the review, say <strong>“Actually, one adult and one child, tomorrow.”</strong> Check that Patliputra stays selected and the counts and date change.</li>
          <li>Confirm the revised journey, simulate payment and open the verification link on the ticket. Check that both screens show the same journey and fare.</li>
        </ol>
        <p className="mt-6 text-lg">From Chennai Central, you can also try New Delhi, Mumbai CSMT, Howrah Junction, Bengaluru City or Vijayawada Junction.</p>
        <p className="mt-6 rounded-xl bg-amber-50 p-4">If the mic is unavailable, choose <strong>Type instead</strong> and enter the same phrases. This uses the same booking flow and is recorded as assisted input.</p>
        <p className="mt-4 text-sm text-slate-600">Fares and payments are simulated. Tickets are not valid for travel.</p>
      </div>
    </main>
  );
}
