// Data and hooks for the SNCInn website: the feature catalogue (what the
// system does, grouped), the listed hotels, and each hotel's card colours.
import { useEffect, useState } from 'react'
import {
  CalendarRange, LogIn, Receipt, BellRing, Sparkles, Wrench, ClipboardList, BarChart3, ShieldCheck, WifiOff,
  UserRound, Building2, FileSpreadsheet, History, Users, Banknote, BedDouble,
} from '../icons'
import { publicClient } from '../lib/client'

export const FEATURE_GROUPS = [
  {
    id: 'front-desk', title: 'Front desk', blurb: 'Everything reception does, in a few taps.',
    items: [
      { icon: CalendarRange, title: 'Rooms & bookings', desc: 'A live room calendar for walk-in, phone, online and corporate bookings. The system itself refuses double-bookings.' },
      { icon: LogIn, title: 'Check-in & check-out', desc: 'Record the guest\'s ID (with a photo), assign the room and check them in in under three minutes.' },
      { icon: Users, title: 'Guest records', desc: 'Every guest and every stay, searchable by name, phone or ID number. Returning guests are booked in seconds.' },
    ],
  },
  {
    id: 'billing', title: 'Billing & payments', blurb: 'Accurate bills in both currencies.',
    items: [
      { icon: Receipt, title: 'Bills that add up', desc: 'Room nights, food, laundry and transfers on one bill, with discounts and a running balance.' },
      { icon: Banknote, title: 'USD and SSP', desc: 'Take cash, mobile money, bank transfer or card in either currency. Each payment keeps the exchange rate of its day.' },
      { icon: FileSpreadsheet, title: 'Invoices & receipts', desc: 'Branded invoices and receipts to print or save as PDF, addressed to the guest or to their company or NGO.' },
    ],
  },
  {
    id: 'guests', title: 'Guest experience', blurb: 'Guests ask, staff answer, nobody waits.',
    items: [
      { icon: UserRound, title: 'Guest portal', desc: 'Guests sign in on their own phone to see their stay and bill and to report a problem or ask for towels, cleaning, food or repairs. Nothing in the room to scan or lose.' },
      { icon: BellRing, title: 'Instant alerts', desc: 'Requests pop up on staff screens the moment they are sent, and are flagged if nobody answers within 15 minutes.' },
      { icon: Building2, title: 'Online booking page', desc: 'Your hotel listed on the SNCInn website with rooms and rates. Booking requests land straight on your calendar.' },
    ],
  },
  {
    id: 'operations', title: 'Operations', blurb: 'The manager hands out the work; the team gets it done.',
    items: [
      { icon: ClipboardList, title: 'Work orders', desc: 'The manager assigns a task to a person, for a room or any place in the hotel, with a priority and a deadline.' },
      { icon: Sparkles, title: 'Housekeeping', desc: 'Every check-out adds the room to the cleaning list. When it is clean, the room is available to sell again.' },
      { icon: Wrench, title: 'Maintenance', desc: 'Report problems, track repairs and costs, and get reminders for routine work like servicing the generator.' },
    ],
  },
  {
    id: 'management', title: 'Management', blurb: 'See the whole hotel from anywhere.',
    items: [
      { icon: BarChart3, title: 'Dashboard & reports', desc: 'Occupancy, money in, the next seven nights, average rate and revenue per room, exportable to Excel.' },
      { icon: History, title: 'Audit trail', desc: 'Who changed what and when: every booking, rate, payment and staff change is recorded.' },
      { icon: ShieldCheck, title: 'Access that fits your hotel', desc: 'Small: one manager account. Medium: a manager and staff. Custom: owner, manager, reception, housekeeping and maintenance, each seeing only what they need. Guests use their own guest portal on every plan.' },
    ],
  },
  {
    id: 'offline', title: 'Built for local conditions', blurb: 'Power cuts and slow internet are part of the plan.',
    items: [
      { icon: WifiOff, title: 'Works offline', desc: 'Reception keeps booking, checking in and taking payments without a connection. Everything syncs when it returns.' },
      { icon: BedDouble, title: 'Phone-first', desc: 'Designed for the phones and tablets your team already has, with big buttons and plain words.' },
      { icon: Building2, title: 'Many properties', desc: 'Run more than one hotel from one account and switch between them in a tap.' },
    ],
  },
]

/** Listed hotels from the backend (or the demo hotel before launch). */
export function useHotels() {
  const [hotels, setHotels] = useState(undefined)
  const [error, setError] = useState(null)
  useEffect(() => {
    let alive = true
    publicClient().rpc('public_hotels').then(({ data, error: e }) => {
      if (!alive) return
      if (e) setError('We could not load the hotels just now.')
      setHotels(data ?? [])
    })
    return () => { alive = false }
  }, [])
  return { hotels, error }
}

// A solid colour per hotel for its card and page header, until the hotel
// uploads photos. Chosen from the slug, so a hotel always gets the same one.
// (Six colours: the sample hotels each get a different one.)
const COVERS = ['bg-[#233D4D]', 'bg-[#1F5E43]', 'bg-[#4B3B78]', 'bg-[#8A3B12]', 'bg-[#2C4F7C]', 'bg-[#6B4E16]']
export const coverFor = (slug = '') => COVERS[[...slug].reduce((s, c) => s + c.charCodeAt(0), 0) % COVERS.length]

