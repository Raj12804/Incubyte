import { useEffect, useMemo, useState } from "react";
import { CalendarDays, MapPin, Ticket, Search, LogIn, LogOut, Plus, UserRound, X, Armchair } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const money = value => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value || 0);
const blankEvent = { event_code:"", name:"", venue:"", category:"Concert", event_date:"", ticket_price:499, total_seats:100 };

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("user") || "null"));
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [page, setPage] = useState("events");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [notice, setNotice] = useState("");
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({name:"",email:"",password:""});
  const [eventForm, setEventForm] = useState(blankEvent);
  const [editingId, setEditingId] = useState(null);
  const [showEventForm, setShowEventForm] = useState(false);

  async function api(path, options = {}) {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: { "Content-Type":"application/json", ...(token ? {Authorization:`Bearer ${token}`} : {}), ...(options.headers || {}) }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Something went wrong.");
    return data;
  }
  async function loadEvents() {
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (category) params.set("category", category);
      const data = await api(`/api/events${params.toString() ? `/search?${params}` : ""}`);
      setEvents(data.events || []);
    } catch (e) { setNotice(e.message); }
  }
  async function loadBookings() {
    if (!token) return;
    try { setBookings((await api("/api/bookings/me")).bookings || []); }
    catch (e) { setNotice(e.message); }
  }
  useEffect(() => { loadEvents(); }, [query, category]);
  useEffect(() => { if (token) { loadBookings(); } else setBookings([]); }, [token]);
  const isAdmin = user?.role === "admin";

  async function submitAuth(e) {
    e.preventDefault();
    try {
      const data = await api(`/api/auth/${authMode}`, { method:"POST", body:JSON.stringify(authForm) });
      if (authMode === "register") {
        setNotice("Account created. Please log in.");
        setAuthMode("login");
      } else {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        setToken(data.token); setUser(data.user); setPage("events"); setNotice("Welcome back!");
      }
    } catch (e) { setNotice(e.message); }
  }
  function logout() {
    localStorage.removeItem("token"); localStorage.removeItem("user");
    setToken(""); setUser(null); setPage("events"); setNotice("You have been logged out.");
  }
  async function book(event) {
    if (!token) { setPage("auth"); setNotice("Please log in to book tickets."); return; }
    const raw = window.prompt(`How many tickets for ${event.name}?`, "1");
    if (raw === null) return;
    const tickets = Number(raw);
    try {
      await api(`/api/events/${event.id}/book`, {method:"POST",body:JSON.stringify({tickets})});
      setNotice("Your booking is confirmed."); await loadEvents(); await loadBookings();
    } catch (e) { setNotice(e.message); }
  }
  async function cancelBooking(id) {
    if (!window.confirm("Cancel this booking?")) return;
    try { await api(`/api/bookings/${id}/cancel`, {method:"POST",body:"{}"}); setNotice("Booking cancelled."); await loadBookings(); await loadEvents(); }
    catch (e) { setNotice(e.message); }
  }
  function startEdit(event) {
    setEditingId(event.id);
    setEventForm({...event, event_date:event.event_date.slice(0,16)});
    setShowEventForm(true);
  }
  async function saveEvent(e) {
    e.preventDefault();
    const payload = {...eventForm, ticket_price:Number(eventForm.ticket_price), total_seats:Number(eventForm.total_seats), event_date:eventForm.event_date.length === 16 ? `${eventForm.event_date}:00` : eventForm.event_date};
    try {
      await api(editingId ? `/api/events/${editingId}` : "/api/events", {method:editingId ? "PUT":"POST",body:JSON.stringify(payload)});
      setNotice(editingId ? "Event updated." : "Event created.");
      setShowEventForm(false); setEditingId(null); setEventForm(blankEvent); await loadEvents();
    } catch (e) { setNotice(e.message); }
  }
  async function deleteEvent(id) {
    if (!window.confirm("Delete this event? Events with booking history cannot be deleted.")) return;
    try { await api(`/api/events/${id}`, {method:"DELETE"}); setNotice("Event deleted."); await loadEvents(); }
    catch (e) { setNotice(e.message); }
  }
  async function addSeats(id) {
    const seats = Number(window.prompt("How many seats should be added?", "20"));
    if (!Number.isInteger(seats) || seats < 1) return;
    try { await api(`/api/events/${id}/add-seats`, {method:"POST",body:JSON.stringify({seats})}); setNotice("Seats added."); await loadEvents(); }
    catch (e) { setNotice(e.message); }
  }
  const upcoming = useMemo(() => events, [events]);

  return <div className="min-h-screen">
    <header className="bg-slate-950 text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5">
        <button className="text-2xl font-black tracking-tight" onClick={()=>setPage("events")}>evently<span className="text-violet-400">.</span></button>
        <nav className="flex items-center gap-2 text-sm">
          <button onClick={()=>setPage("events")} className={`rounded-xl px-3 py-2 ${page==="events"?"bg-white/15":"hover:bg-white/10"}`}>Explore</button>
          {token && <button onClick={()=>setPage("bookings")} className={`rounded-xl px-3 py-2 ${page==="bookings"?"bg-white/15":"hover:bg-white/10"}`}>My bookings</button>}
          {isAdmin && <button onClick={()=>{setEditingId(null);setEventForm(blankEvent);setShowEventForm(true)}} className="rounded-xl bg-violet-500 px-3 py-2 font-semibold hover:bg-violet-400"><Plus size={16} className="mr-1 inline"/>Add event</button>}
          {token ? <button onClick={logout} className="rounded-xl border border-white/20 px-3 py-2"><LogOut size={15} className="mr-1 inline"/>Logout</button> : <button onClick={()=>setPage("auth")} className="rounded-xl bg-white px-3 py-2 font-semibold text-slate-900"><LogIn size={15} className="mr-1 inline"/>Sign in</button>}
        </nav>
      </div>
    </header>

    <main className="mx-auto max-w-7xl px-5 py-8">
      {notice && <div className="mb-5 flex items-center justify-between rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-900"><span>{notice}</span><button onClick={()=>setNotice("")}><X size={16}/></button></div>}

      {page === "events" && <>
        <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-slate-900 to-violet-900 px-7 py-12 text-white md:px-12">
          <p className="mb-3 text-sm font-bold uppercase tracking-[.22em] text-violet-300">Make plans worth remembering</p>
          <h1 className="max-w-2xl text-4xl font-black leading-tight md:text-6xl">Find your next <span className="text-violet-300">live moment.</span></h1>
          <p className="mt-4 max-w-xl text-slate-300">Discover concerts, sport, theatre and experiences happening around you.</p>
          <div className="mt-8 flex max-w-2xl flex-col gap-3 rounded-2xl bg-white p-3 sm:flex-row">
            <div className="flex flex-1 items-center gap-2 px-2 text-slate-500"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search events, venues..." className="w-full py-2 text-slate-900 outline-none"/></div>
            <select value={category} onChange={e=>setCategory(e.target.value)} className="rounded-xl bg-slate-100 px-4 py-3 text-slate-800 outline-none"><option value="">All categories</option><option>Concert</option><option>Conference</option><option>Sports</option><option>Theatre</option></select>
          </div>
        </section>
        <div className="mb-5 mt-10 flex items-end justify-between"><div><p className="text-sm font-bold uppercase tracking-widest text-violet-600">The lineup</p><h2 className="mt-1 text-3xl font-black text-slate-900">Upcoming events</h2></div><span className="text-sm text-slate-500">{upcoming.length} events found</span></div>
        {upcoming.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {upcoming.map((event,index)=><article key={event.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
            <div className={`relative flex h-36 items-end bg-gradient-to-br ${["from-fuchsia-700 to-indigo-950","from-cyan-700 to-blue-950","from-orange-600 to-rose-950"][index%3]} p-5 text-white`}><span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider">{event.category}</span><Ticket className="absolute right-5 top-5 opacity-40" size={42}/></div>
            <div className="p-5"><h3 className="text-xl font-extrabold text-slate-900">{event.name}</h3><p className="mt-3 flex items-center gap-2 text-sm text-slate-500"><MapPin size={16}/>{event.venue}</p><p className="mt-2 flex items-center gap-2 text-sm text-slate-500"><CalendarDays size={16}/>{new Date(event.event_date).toLocaleString()}</p>
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"><div><p className="text-xs text-slate-400">Starting from</p><p className="text-lg font-black">{money(event.ticket_price)}</p><p className="text-xs text-slate-500">{event.available_seats} seats left</p></div><button disabled={event.available_seats<1 || new Date(event.event_date)<=new Date()} onClick={()=>book(event)} className="rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:bg-slate-300">Book tickets</button></div>
              {isAdmin && <div className="mt-4 flex gap-2 border-t pt-3"><button onClick={()=>startEdit(event)} className="text-sm font-semibold text-violet-700">Edit</button><button onClick={()=>addSeats(event.id)} className="text-sm font-semibold text-slate-600">Add seats</button><button onClick={()=>deleteEvent(event.id)} className="text-sm font-semibold text-rose-600">Delete</button></div>}
            </div>
          </article>)}
        </div> : <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">No upcoming events match your search.</div>}
      </>}

      {page === "auth" && <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl bg-white shadow-xl md:grid-cols-2"><div className="bg-gradient-to-br from-indigo-950 to-violet-800 p-10 text-white"><Ticket size={40}/><h2 className="mt-8 text-3xl font-black">Your next great night starts here.</h2><p className="mt-4 text-indigo-100">Sign in to book tickets and keep all your plans in one place.</p></div><form onSubmit={submitAuth} className="space-y-4 p-8 md:p-10"><h2 className="text-2xl font-black">{authMode==="login"?"Welcome back":"Create account"}</h2>{authMode==="register" && <input required placeholder="Full name" value={authForm.name} onChange={e=>setAuthForm({...authForm,name:e.target.value})} className="w-full rounded-xl border p-3"/>}<input required type="email" placeholder="Email address" value={authForm.email} onChange={e=>setAuthForm({...authForm,email:e.target.value})} className="w-full rounded-xl border p-3"/><input required minLength="8" type="password" placeholder="Password (min. 8 characters)" value={authForm.password} onChange={e=>setAuthForm({...authForm,password:e.target.value})} className="w-full rounded-xl border p-3"/><button className="w-full rounded-xl bg-violet-700 p-3 font-bold text-white hover:bg-violet-600">{authMode==="login"?"Sign in":"Register"}</button><p className="text-sm text-slate-500">{authMode==="login"?"New to Evently?":"Already have an account?"} <button type="button" onClick={()=>setAuthMode(authMode==="login"?"register":"login")} className="font-bold text-violet-700">{authMode==="login"?"Create account":"Sign in"}</button></p></form></div>}

      {page === "bookings" && <section><p className="text-sm font-bold uppercase tracking-widest text-violet-600">Your tickets</p><h2 className="mb-6 mt-1 text-3xl font-black">My bookings</h2>{bookings.length ? <div className="space-y-4">{bookings.map(b=><article key={b.id} className="flex flex-col justify-between gap-4 rounded-2xl border bg-white p-5 shadow-sm sm:flex-row sm:items-center"><div><div className="flex items-center gap-2"><h3 className="text-lg font-extrabold">{b.event_name}</h3><span className={`rounded-full px-2 py-1 text-xs font-bold ${b.status==="confirmed"?"bg-emerald-100 text-emerald-700":"bg-slate-100 text-slate-500"}`}>{b.status}</span></div><p className="mt-2 text-sm text-slate-500">{b.venue} · {new Date(b.event_date).toLocaleString()}</p><p className="mt-1 text-sm text-slate-600">{b.tickets} ticket(s) · {money(b.total_price)}</p></div>{b.status==="confirmed" && new Date(b.event_date)>new Date() && <button onClick={()=>cancelBooking(b.id)} className="rounded-xl border border-rose-200 px-4 py-2 text-sm font-bold text-rose-600 hover:bg-rose-50">Cancel booking</button>}</article>)}</div>:<div className="rounded-2xl border border-dashed bg-white p-12 text-center text-slate-500">You have no bookings yet. Explore events to get started.</div>}</section>}
    </main>

    {showEventForm && isAdmin && <div className="fixed inset-0 z-20 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4"><form onSubmit={saveEvent} className="my-6 w-full max-w-xl space-y-3 rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-center justify-between"><h2 className="text-xl font-black">{editingId?"Update event":"Create event"}</h2><button type="button" onClick={()=>setShowEventForm(false)}><X/></button></div>
      {[["event_code","Event code"],["name","Event name"],["venue","Venue"],["category","Category"]].map(([key,label])=><label key={key} className="block text-sm font-semibold">{label}<input required value={eventForm[key]} onChange={e=>setEventForm({...eventForm,[key]:e.target.value})} className="mt-1 w-full rounded-lg border p-2.5 font-normal"/></label>)}
      <label className="block text-sm font-semibold">Date and time<input required type="datetime-local" value={eventForm.event_date} onChange={e=>setEventForm({...eventForm,event_date:e.target.value})} className="mt-1 w-full rounded-lg border p-2.5 font-normal"/></label>
      <div className="grid grid-cols-2 gap-3"><label className="text-sm font-semibold">Ticket price<input required type="number" min="0" step="0.01" value={eventForm.ticket_price} onChange={e=>setEventForm({...eventForm,ticket_price:e.target.value})} className="mt-1 w-full rounded-lg border p-2.5 font-normal"/></label><label className="text-sm font-semibold">Total seats<input required type="number" min="0" step="1" value={eventForm.total_seats} onChange={e=>setEventForm({...eventForm,total_seats:e.target.value})} className="mt-1 w-full rounded-lg border p-2.5 font-normal"/></label></div>
      <button className="w-full rounded-xl bg-violet-700 p-3 font-bold text-white">{editingId?"Save changes":"Create event"}</button></form></div>}
    <footer className="mt-16 border-t bg-white py-7 text-center text-sm text-slate-400">Made for live moments · Evently</footer>
  </div>;
}
