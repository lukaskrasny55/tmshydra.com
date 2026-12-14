
import React, { useRef, useState } from 'react';
import { Calendar as CalendarIcon, Clock, CheckCircle, Send, User, Phone, Mail, MapPin, ChevronLeft, ChevronRight } from 'lucide-react';
import { trackConversion } from './GoogleAds';
import { HoneypotField, useFormGuard, validateMessage, validateName, validatePhone, wasIgnored } from './formGuard';

const WEEKDAY_LABELS = ['Po', 'Ut', 'St', 'Št', 'Pi', 'So', 'Ne'];

// How far ahead a customer can book — long enough that "the calendar looks
// empty" is never the reason someone can't find a slot, short enough that we
// aren't promising availability we can't realistically plan for yet.
const MAX_WEEKS_AHEAD = 8;

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addDays(d: Date, n: number): Date {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + n);
  return copy;
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

// Plain 'YYYY-MM-DD', no time/zone component. We used to send
// d.toISOString() (a full UTC instant) — for Slovak local midnight that's
// always the previous day in UTC (UTC+1/+2), so the server (running in UTC)
// saw every booking as one calendar day earlier than what was actually
// clicked. That silently rejected valid weekdays whenever the shift landed
// on a Saturday/Sunday (every Monday booking, for one). A bare date string
// carries the calendar day unambiguously, independent of any timezone.
function toDateOnlyString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Dates the team is unavailable for new obhliadky. Shown to visitors as
// "Obsadené" (fully booked) rather than simply greyed out/disabled like a
// weekend or a day outside the booking window — the point is that it reads
// as high demand, not as "we're closed". Add/remove ranges here as needed;
// each is inclusive of both start and end. 30.8.2026: blocked 13.–21.9.2026.
const BLOCKED_RANGES: { start: string; end: string }[] = [
  { start: '2026-09-13', end: '2026-09-21' },
];

function parseDateOnly(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function isBlockedDate(d: Date): boolean {
  const day = startOfDay(d);
  return BLOCKED_RANGES.some(({ start, end }) => day >= parseDateOnly(start) && day <= parseDateOnly(end));
}

// Mon-first grid for the given month: null cells pad out the leading days
// from the previous month so the 1st lands under the correct weekday column.
function buildMonthGrid(monthDate: Date): (Date | null)[] {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const leadingBlanks = (firstOfMonth.getDay() + 6) % 7; // getDay(): 0=Sun..6=Sat -> 0=Mon..6=Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < leadingBlanks; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) cells.push(new Date(year, month, day));
  return cells;
}

export const BookingCalendar: React.FC = () => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [booking, setBooking] = useState({
    date: '',
    time: '',
    name: '',
    phone: '',
    email: '',
    address: '',
    message: ''
  });

  const availableTimes = ['09:00', '11:00', '13:00', '15:00'];

  const [formError, setFormError] = useState<string | null>(null);
  const guard = useFormGuard();

  const today = startOfDay(new Date());
  const minSelectable = addDays(today, 1); // earliest bookable day is tomorrow
  const maxSelectable = addDays(today, MAX_WEEKS_AHEAD * 7);

  const [viewMonth, setViewMonth] = useState(() => new Date(minSelectable.getFullYear(), minSelectable.getMonth(), 1));

  function isSelectableDate(d: Date): boolean {
    const dow = d.getDay();
    if (dow === 0 || dow === 6) return false; // no weekend obhliadky
    if (isBlockedDate(d)) return false; // fully booked, see BLOCKED_RANGES
    return d >= minSelectable && d <= maxSelectable;
  }

  const monthCells = buildMonthGrid(viewMonth);
  const canGoPrevMonth =
    viewMonth.getFullYear() > minSelectable.getFullYear() ||
    (viewMonth.getFullYear() === minSelectable.getFullYear() && viewMonth.getMonth() > minSelectable.getMonth());
  const canGoNextMonth =
    viewMonth.getFullYear() < maxSelectable.getFullYear() ||
    (viewMonth.getFullYear() === maxSelectable.getFullYear() && viewMonth.getMonth() < maxSelectable.getMonth());

  // Blocks double/triple submits (3 identical bookings arrived within 0.2 s on
  // 10.12.2026): a ref changes immediately, unlike state.
  const inFlight = useRef(false);

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      await submitBooking();
    } finally {
      inFlight.current = false;
    }
  };

  const submitBooking = async () => {
    setFormError(null);

    // Honeypot filled: a script, not a visitor. Pretend it worked, send and
    // count nothing.
    if (guard.honeypot.trim().length > 0) {
      setStep(3);
      return;
    }

    const problem = validateName(booking.name) || validatePhone(booking.phone) || validateMessage(booking.message);
    if (problem) {
      setFormError(problem);
      return;
    }
    if (guard.looksAutomated()) {
      setFormError('Skontrolujte prosím údaje a odošlite rezerváciu znova.');
      return;
    }

    const response = await fetch('/api/send-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        type: 'booking',
        name: booking.name,
        email: booking.email,
        phone: booking.phone,
        address: booking.address,
        date: booking.date,
        time: booking.time,
        message: booking.message.trim() || 'Bez poznámky.',
        ...guard.payload(),
      }),
    });

    if (response.ok) {
      setStep(3);
      if (!(await wasIgnored(response))) {
        trackConversion('booking');
      }
    } else {
      alert('Chyba pri odoslaní rezervácie. Skúste to prosím neskôr.');
    }
  };

  if (step === 3) {
    return (
      <section id="calendar" className="py-12 bg-slate-50 scroll-mt-20 w-full max-w-full">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <div className="bg-white p-8 rounded-3xl shadow-xl border border-blue-100 animate-in zoom-in duration-500">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-12 h-12 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Požiadavka odoslaná!</h2>
            <p className="text-lg text-slate-600 mb-8">
              Ďakujeme, {booking.name}. Budeme vás kontaktovať ohľadom potvrdenia termínu <strong>{new Date(booking.date).toLocaleDateString('sk-SK')}</strong> o <strong>{booking.time}</strong>.
            </p>
            <button 
              onClick={() => { setStep(1); setBooking({ date: '', time: '', name: '', phone: '', email: '', address: '', message: '' }); }}
              className="text-blue-600 font-bold hover:underline"
            >
              Naplánovať ďalšiu obhliadku
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="calendar" className="py-12 bg-slate-50 scroll-mt-20 border-t border-slate-100 w-full max-w-full">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center p-3 bg-blue-100 rounded-2xl mb-4">
            <CalendarIcon className="w-8 h-8 text-blue-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-4">Rezervujte si bezplatnú obhliadku</h2>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Vyberte si termín, ktorý vám vyhovuje. Prídeme, zameriame a poradíme vám najlepšie riešenie pre vašu strechu.
          </p>
        </div>

        <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-200">
          <div className="flex flex-col md:flex-row">
            {/* Steps indicator */}
            <div className="bg-slate-900 md:w-64 p-8 text-white">
              <div className="space-y-8">
                <div className={`flex items-center gap-4 ${step === 1 ? 'opacity-100' : 'opacity-40'}`}>
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold border-2 ${step === 1 ? 'bg-blue-600 border-blue-600' : 'border-slate-500'}`}>1</div>
                  <span className="font-semibold">Termín</span>
                </div>
                <div className={`flex items-center gap-4 ${step === 2 ? 'opacity-100' : 'opacity-40'}`}>
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold border-2 ${step === 2 ? 'bg-blue-600 border-blue-600' : 'border-slate-500'}`}>2</div>
                  <span className="font-semibold">Údaje</span>
                </div>
              </div>
            </div>

            <div className="flex-grow p-8 sm:p-8">
              {step === 1 ? (
                <div className="animate-in slide-in-from-right duration-300">
                  <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                    <CalendarIcon className="w-5 h-5 text-blue-600" />
                    Vyberte deň
                  </h3>
                  <div className="mb-10">
                    <div className="flex items-center justify-between mb-4">
                      <button
                        type="button"
                        onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1))}
                        disabled={!canGoPrevMonth}
                        aria-label="Predchádzajúci mesiac"
                        className="w-9 h-9 rounded-full flex items-center justify-center border-2 border-slate-100 hover:border-blue-200 disabled:opacity-20 disabled:hover:border-slate-100 transition-all"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <div className="font-bold text-slate-900 capitalize">
                        {viewMonth.toLocaleDateString('sk-SK', { month: 'long', year: 'numeric' })}
                      </div>
                      <button
                        type="button"
                        onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1))}
                        disabled={!canGoNextMonth}
                        aria-label="Nasledujúci mesiac"
                        className="w-9 h-9 rounded-full flex items-center justify-center border-2 border-slate-100 hover:border-blue-200 disabled:opacity-20 disabled:hover:border-slate-100 transition-all"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2">
                      {WEEKDAY_LABELS.map((label) => (
                        <div key={label} className="text-center text-xs font-bold uppercase text-slate-400">
                          {label}
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1 sm:gap-2">
                      {monthCells.map((d, i) => {
                        if (!d) return <div key={i} />;
                        const selectable = isSelectableDate(d);
                        const isSelected = booking.date !== '' && isSameDay(new Date(booking.date), d);
                        const dow = d.getDay();
                        const isWeekend = dow === 0 || dow === 6;
                        // Distinct from the plain "not selectable" look (weekends,
                        // outside the booking window) — this should read to a
                        // visitor as "someone else already took this day", not as
                        // "unavailable for some other reason".
                        const isFullyBooked = !isWeekend && isBlockedDate(d);
                        return (
                          <button
                            key={i}
                            type="button"
                            disabled={!selectable}
                            title={isFullyBooked ? 'Obsadené' : undefined}
                            onClick={() => setBooking({ ...booking, date: toDateOnlyString(d) })}
                            className={`aspect-square rounded-lg text-sm font-bold transition-all ${
                              isSelected
                                ? 'bg-blue-600 text-white shadow-lg'
                                : selectable
                                ? 'bg-white border-2 border-slate-100 hover:border-blue-300 text-slate-700'
                                : isFullyBooked
                                ? 'bg-red-50 text-red-300 line-through cursor-not-allowed'
                                : 'text-slate-300 cursor-not-allowed'
                            }`}
                          >
                            {d.getDate()}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {booking.date && (
                    <div className="animate-in fade-in slide-in-from-top duration-300">
                      <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                        <Clock className="w-5 h-5 text-blue-600" />
                        Vyberte čas
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-10">
                        {availableTimes.map((t) => (
                          <button
                            key={t}
                            onClick={() => setBooking({ ...booking, time: t })}
                            className={`py-3 rounded-xl border-2 font-bold transition-all ${
                              booking.time === t 
                                ? 'bg-blue-600 border-blue-600 text-white shadow-lg' 
                                : 'bg-white border-slate-100 hover:border-blue-200 text-slate-700'
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end mt-12">
                    <button
                      disabled={!booking.date || !booking.time}
                      onClick={() => {
                        // Plain GA funnel event (not an Ads conversion) so we
                        // can see the drop-off between "picked a slot" and
                        // "actually submitted contact details", without
                        // polluting the real booking conversion count.
                        if (typeof window !== 'undefined' && typeof (window as any).gtag === 'function') {
                          (window as any).gtag('event', 'booking_step1_completed');
                        }
                        setStep(2);
                      }}
                      className="bg-slate-900 text-white px-8 py-3.5 rounded-xl font-bold disabled:opacity-20 transition-all hover:bg-slate-800"
                    >
                      Pokračovať k údajom
                    </button>
                  </div>
                </div>
              ) : (
                <div className="animate-in slide-in-from-right duration-300">
                  <h3 className="text-xl font-bold mb-6">Vaše kontaktné údaje</h3>
                  <form onSubmit={handleBooking} className="space-y-6">
                    <HoneypotField value={guard.honeypot} onChange={guard.setHoneypot} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
                        <input
                          required
                          type="text"
                          placeholder="Meno a priezvisko"
                          value={booking.name}
                          onChange={(e) => setBooking({ ...booking, name: e.target.value })}
                          className="w-full pl-12 pr-4 py-4 rounded-xl border-2 border-slate-100 focus:border-blue-500 focus:ring-0 outline-none transition-all"
                        />
                      </div>
                      <div className="relative">
                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
                        <input
                          required
                          type="tel"
                          placeholder="Telefónne číslo"
                          value={booking.phone}
                          onChange={(e) => setBooking({ ...booking, phone: e.target.value })}
                          className="w-full pl-12 pr-4 py-4 rounded-xl border-2 border-slate-100 focus:border-blue-500 focus:ring-0 outline-none transition-all"
                        />
                      </div>
                    </div>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
                      <input
                        required
                        type="email"
                        placeholder="E-mail"
                        value={booking.email}
                        onChange={(e) => setBooking({ ...booking, email: e.target.value })}
                        className="w-full pl-12 pr-4 py-4 rounded-xl border-2 border-slate-100 focus:border-blue-500 focus:ring-0 outline-none transition-all"
                      />
                    </div>
                    <div className="relative">
                      <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
                      <input
                        required
                        type="text"
                        placeholder="Mesto / obec"
                        value={booking.address}
                        onChange={(e) => setBooking({ ...booking, address: e.target.value })}
                        className="w-full pl-12 pr-4 py-4 rounded-xl border-2 border-slate-100 focus:border-blue-500 focus:ring-0 outline-none transition-all"
                      />
                      <p className="mt-2 ml-1 text-xs text-slate-400">
                        Stačí mesto alebo obec, presnú adresu doriešime telefonicky pri potvrdení termínu.
                      </p>
                    </div>
                    <div className="relative">
                      <textarea
                        placeholder="Poznámka (nepovinné)"
                        value={booking.message}
                        onChange={(e) => setBooking({ ...booking, message: e.target.value })}
                        rows={3}
                        maxLength={2000}
                        className="w-full px-4 py-4 rounded-xl border-2 border-slate-100 focus:border-blue-500 focus:ring-0 outline-none transition-all resize-none"
                      />
                    </div>

                    {formError && (
                      <p role="alert" className="text-sm text-red-600">
                        {formError}
                      </p>
                    )}

                    <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-6">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="text-slate-500 font-bold hover:text-slate-800"
                      >
                        Späť na výber termínu
                      </button>
                      <button
                        type="submit"
                        className="bg-blue-600 text-white px-8 py-3.5 rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg flex items-center gap-2"
                      >
                        <Send className="w-5 h-5" />
                        Odoslať rezerváciu
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
