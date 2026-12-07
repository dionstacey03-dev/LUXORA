import React, { useState } from 'react';
import { Calendar, CheckCircle2, Clock, Users } from 'lucide-react';
import { useLuxora } from '../context/LuxoraContext.tsx';
import { FLOOR_ZONES, getZoneLabel } from '../data/floorPlanZones.ts';
import { TRANSLATIONS } from '../data/i18n.ts';
import { DiningFloorMap } from './DiningFloorMap.tsx';
import type { SeatingPreference } from '../types/luxora.ts';

const TIME_SLOTS = ['12:00', '13:30', '18:30', '19:30', '20:30', '21:30'];

export const ReservationPage: React.FC = () => {
  const {
    language,
    user,
    signInWithGoogle,
    reservations,
    submitReservation,
    updateReservationStatus,
    showToast,
  } = useLuxora();

  const t = TRANSLATIONS[language];

  // Reservations follow the restaurant's local Sri Lanka calendar (Asia/Colombo).
  const todayStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Colombo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  const [date, setDate] = useState(todayStr);
  const [timeSlot, setTimeSlot] = useState('19:30');
  const [guestsCount, setGuestsCount] = useState(2);
  const [seatingPreference, setSeatingPreference] = useState<SeatingPreference>('main_dining');
  const [occasion, setOccasion] = useState('Evening Dining');
  const [specialRequests, setSpecialRequests] = useState('');
  const [guestName, setGuestName] = useState(user?.displayName || '');
  const [guestEmail, setGuestEmail] = useState(user?.email || '');
  const [guestPhone, setGuestPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedId, setConfirmedId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    setSubmitting(true);
    try {
      const id = await submitReservation({
        guestName: guestName.trim() || user.displayName || 'LUXORA Guest',
        guestEmail: guestEmail.trim() || user.email || '',
        guestPhone: guestPhone.trim(),
        date,
        timeSlot,
        guestsCount,
        seatingPreference,
        occasion,
        ...(specialRequests.trim() ? { specialRequests: specialRequests.trim() } : {}),
      });
      setConfirmedId(id);
      setSpecialRequests('');
      showToast('Reservation request received. Our Maître D’ will confirm shortly.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit reservation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 pb-28 md:pb-16">
      <div className="pb-6 border-b border-black/10 dark:border-white/10 mb-10">
        <p className="text-xs tracking-[0.2em] uppercase text-[#9A7B3E] dark:text-[#D6B779] mb-2">
          LUXORA Concierge Desk
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold">{t.reserveHeading}</h1>
        <p className="mt-2 text-sm text-[#4F4A43] dark:text-[#CFC8BC]">
          Submit your preferred date, seating salon, and occasion. All requests are verified by our Maître D&apos; before final table confirmation.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 p-6 sm:p-8 rounded-xl bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10 space-y-5"
        >
          {confirmedId && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3 text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Reservation Request Submitted ({confirmedId.slice(0, 12)})</p>
                <p className="text-xs text-[#6B655C] dark:text-[#CFC8BC] mt-0.5">
                  Status: Pending Maître D&apos; Confirmation. View live updates on the right.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#6B655C] dark:text-[#969086] mb-1.5">
                <Calendar className="w-3.5 h-3.5 inline mr-1" /> Date *
              </label>
              <input
                type="date"
                required
                min={todayStr}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F8F5EF] dark:bg-[#101010] border border-black/12 dark:border-white/12 font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6B655C] dark:text-[#969086] mb-1.5">
                <Users className="w-3.5 h-3.5 inline mr-1" /> Party Size *
              </label>
              <select
                value={guestsCount}
                onChange={(e) => setGuestsCount(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F8F5EF] dark:bg-[#101010] border border-black/12 dark:border-white/12"
              >
                {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => (
                  <option key={n} value={n}>
                    {n} Guest{n === 1 ? '' : 's'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6B655C] dark:text-[#969086] mb-2">
              <Clock className="w-3.5 h-3.5 inline mr-1" /> Preferred Seating Time
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {TIME_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setTimeSlot(slot)}
                  className={`py-2 text-xs font-mono-num rounded-lg border transition-colors cursor-pointer ${
                    timeSlot === slot
                      ? 'border-[#9A7B3E] dark:border-[#D6B779] bg-[#9A7B3E] text-white dark:bg-[#D6B779] dark:text-[#101010] font-medium'
                      : 'border-black/12 dark:border-white/12'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <DiningFloorMap
            date={date}
            timeSlot={timeSlot}
            guestsCount={guestsCount}
            selectedZone={seatingPreference}
            onSelectZone={setSeatingPreference}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#6B655C] dark:text-[#969086] mb-1.5">
                Seating Preference
              </label>
              <select
                value={seatingPreference}
                onChange={(e) => setSeatingPreference(e.target.value as SeatingPreference)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F8F5EF] dark:bg-[#101010] border border-black/12 dark:border-white/12 cursor-pointer"
              >
                {FLOOR_ZONES.map((zone) => (
                  <option key={zone.id} value={zone.id}>
                    {zone.label} (Up to {zone.maxPartySize})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6B655C] dark:text-[#969086] mb-1.5">
                Occasion
              </label>
              <select
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F8F5EF] dark:bg-[#101010] border border-black/12 dark:border-white/12"
              >
                <option value="Evening Dining">Evening Dining</option>
                <option value="Anniversary">Anniversary</option>
                <option value="Birthday">Birthday Celebration</option>
                <option value="Business Hosting">Executive Hosting</option>
                <option value="Proposal">Private Proposal</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#6B655C] dark:text-[#969086] mb-1">Full Name *</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Guest name"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F8F5EF] dark:bg-[#101010] border border-black/12 dark:border-white/12"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B655C] dark:text-[#969086] mb-1">Email *</label>
              <input
                type="email"
                required
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="guest@domain.com"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F8F5EF] dark:bg-[#101010] border border-black/12 dark:border-white/12"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B655C] dark:text-[#969086] mb-1">Phone *</label>
              <input
                type="tel"
                required
                minLength={6}
                maxLength={32}
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="+94 77 123 4567"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F8F5EF] dark:bg-[#101010] border border-black/12 dark:border-white/12 font-mono-num"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6B655C] dark:text-[#969086] mb-1">
              Special Requests &amp; Allergies
            </label>
            <textarea
              rows={3}
              maxLength={400}
              value={specialRequests}
              onChange={(e) => setSpecialRequests(e.target.value)}
              placeholder="Window table request, floral arrangement, dietary allergies..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F8F5EF] dark:bg-[#101010] border border-black/12 dark:border-white/12"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[46px] px-6 py-3 text-sm font-medium rounded-xl bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] hover:opacity-90 disabled:opacity-45 cursor-pointer"
          >
            {!user
              ? 'Sign In with Google to Request Table'
              : submitting
                ? 'Submitting Request...'
                : 'Submit Reservation Request'}
          </button>
        </form>

        {/* Guest Reservation Ledger */}
        <div className="lg:col-span-5 space-y-4">
          <h2 className="font-display text-2xl font-semibold">Your Reservation Requests</h2>
          {!user ? (
            <div className="p-6 rounded-xl bg-white dark:bg-[#171717] border border-black/8 dark:border-white/8 text-sm text-[#6B655C] dark:text-[#969086]">
              Sign in to view and manage your table reservations.
            </div>
          ) : reservations.length === 0 ? (
            <div className="p-6 rounded-xl bg-white dark:bg-[#171717] border border-black/8 dark:border-white/8 text-sm text-[#6B655C] dark:text-[#969086]">
              No active table reservations yet. Submit the form to request an evening seating.
            </div>
          ) : (
            reservations.map((res) => (
              <div
                key={res.id}
                className="p-5 rounded-xl bg-white dark:bg-[#171717] border border-black/8 dark:border-white/8 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono-num text-[#9A7B3E] dark:text-[#D6B779]">
                    {res.date} · {res.timeSlot}
                  </span>
                  <span className="capitalize font-medium">{res.status}</span>
                </div>
                <p className="font-display text-xl font-semibold">
                  {res.guestsCount} Guests · {getZoneLabel(res.seatingPreference)}
                </p>
                {res.occasion && (
                  <p className="text-xs text-[#6B655C] dark:text-[#969086]">Occasion: {res.occasion}</p>
                )}
                {(res.status === 'pending' || res.status === 'confirmed') && (
                  <button
                    type="button"
                    onClick={() => updateReservationStatus(res.id, 'cancelled')}
                    className="pt-2 text-xs text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                  >
                    Cancel Reservation
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
