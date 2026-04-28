import React, { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "librocomunidad_publicaciones_respaldo";
const ADMIN_PASSWORD = "Sebastian2885-";
const MAX_PHOTOS = 10;
const SUPABASE_URL = import.meta.env?.VITE_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = import.meta.env?.VITE_SUPABASE_ANON_KEY || "";
const HAS_DB = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const emptyForm = {
  title: "",
  description: "",
  grade: "",
  subject: "",
  condition: "Bueno",
  price: "",
  location: "",
  seller: "",
  contact: "",
  images: []
};

function id() {
  return crypto?.randomUUID ? crypto.randomUUID() : String(Date.now());
}

function normalize(row) {
  return {
    id: row.id,
    title: row.title || "",
    description: row.description || "",
    grade: row.grade || "",
    subject: row.subject || "",
    condition: row.condition || "Bueno",
    price: Number(row.price || 0),
    location: row.location || "",
    seller: row.seller || "",
    contact: row.contact || "",
    images: Array.isArray(row.images) ? row.images : [],
    createdAt: row.created_at || row.createdAt || new Date().toISOString(),
    status: row.status || "pending",
    ratingSum: Number(row.rating_sum || row.ratingSum || 0),
    ratingCount: Number(row.rating_count || row.ratingCount || 0),
    reviews: Array.isArray(row.reviews) ? row.reviews : []
  };
}

function toRow(book) {
  return {
    id: book.id,
    title: book.title,
    description: book.description,
    grade: book.grade,
    subject: book.subject,
    condition: book.condition,
    price: book.price,
    location: book.location,
    seller: book.seller,
    contact: book.contact,
    images: book.images || [],
    created_at: book.createdAt,
    status: book.status || "pending",
    rating_sum: book.ratingSum || 0,
    rating_count: book.ratingCount || 0,
    reviews: book.reviews || []
  };
}

async function api(path, options = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(options.headers || {})
    }
  });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return null;
  return res.json();
}

async function loadBooks() {
  if (!HAS_DB) return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  const rows = await api("publications?select=*&order=created_at.desc");
  return rows.map(normalize);
}

async function saveBook(book) {
  if (!HAS_DB) {
    const current = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    const next = [book, ...current];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return book;
  }
  const rows = await api("publications", { method: "POST", body: JSON.stringify(toRow(book)) });
  return normalize(rows[0]);
}

async function updateBook(book) {
  if (!HAS_DB) {
    const current = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    const next = current.map((x) => x.id === book.id ? book : x);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return book;
  }
  const rows = await api(`publications?id=eq.${encodeURIComponent(book.id)}`, { method: "PATCH", body: JSON.stringify(toRow(book)) });
  return normalize(rows[0]);
}

async function deleteBookRemote(bookId) {
  if (!HAS_DB) {
    const current = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current.filter((x) => x.id !== bookId)));
    return;
  }
  await api(`publications?id=eq.${encodeURIComponent(bookId)}`, { method: "DELETE" });
}

function buildBook(form) {
  return {
    id: id(),
    title: form.title.trim(),
    description: form.description.trim(),
    grade: form.grade.trim(),
    subject: form.subject.trim(),
    condition: form.condition,
    price: Number(form.price),
    location: form.location.trim(),
    seller: form.seller.trim(),
    contact: form.contact.trim(),
    images: form.images,
    createdAt: new Date().toISOString(),
    status: "pending",
    ratingSum: 0,
    ratingCount: 0,
    reviews: []
  };
}

function cover(book) {
  return book.images?.[0] || "";
}

function avg(book) {
  return book.ratingCount ? book.ratingSum / book.ratingCount : 0;
}

function stars(value) {
  const n = Math.max(0, Math.min(5, Math.round(Number(value || 0))));
  return "★".repeat(n) + "☆".repeat(5 - n);
}

function price(value) {
  return `$${Number(value).toLocaleString("es-AR")}`;
}

function digits(value) {
  return String(value || "").replace(/[^0-9]/g, "");
}

function isPhone(value) {
  return digits(value).length >= 8;
}

function isEmail(value) {
  return /.+@.+\..+/.test(value || "");
}

function whatsapp(book) {
  const text = `Hola ${book.seller || ""}, vi tu publicación de "${book.title}" en LibroComunidad y me interesa comprarlo. ¿Sigue disponible?`;
  return `https://wa.me/${digits(book.contact)}?text=${encodeURIComponent(text)}`;
}

function Button({ children, className = "", variant = "solid", ...props }) {
  const base = "rounded-2xl px-4 py-3 font-bold transition";
  const style = variant === "outline"
    ? "border border-slate-300 bg-white text-slate-900 hover:bg-slate-100"
    : "bg-emerald-600 text-white hover:bg-emerald-700";
  return <button className={`${base} ${style} ${className}`} {...props}>{children}</button>;
}

function Input({ label, value, onChange, type = "text", required = false, placeholder = "", min }) {
  return (
    <label className="grid gap-1 text-sm font-medium">
      {label}
      <input
        className="rounded-2xl border px-4 py-3 outline-none focus:ring-4 focus:ring-emerald-200"
        type={type}
        value={value}
        required={required}
        min={min}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function TextArea({ label, value, onChange, required = false, placeholder = "" }) {
  return (
    <label className="grid gap-1 text-sm font-medium">
      {label}
      <textarea
        className="resize-none rounded-2xl border px-4 py-3 outline-none focus:ring-4 focus:ring-emerald-200"
        rows={4}
        value={value}
        required={required}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function Modal({ title, children, onClose, wide = false, backLabel = "← Volver" }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className={`max-h-[90vh] w-full overflow-y-auto rounded-[2rem] bg-white p-6 shadow-2xl ${wide ? "max-w-5xl" : "max-w-xl"}`}>
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <button onClick={onClose} type="button" className="mb-2 text-sm font-bold text-slate-500 hover:text-slate-900">{backLabel}</button>
            <h3 className="text-2xl font-black">{title}</h3>
          </div>
          <button onClick={onClose} aria-label="Cerrar" className="rounded-full px-3 py-2 text-lg font-black hover:bg-slate-100">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function App() {
  const [books, setBooks] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState("Todos");
  const [selected, setSelected] = useState(null);
  const [photo, setPhoto] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [adminError, setAdminError] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [review, setReview] = useState({ rating: "5", author: "", comment: "" });
  const [reviewError, setReviewError] = useState("");

  async function refresh() {
    setLoading(true);
    try {
      const data = await loadBooks();
      setBooks(data);
      setStatus(HAS_DB ? "Base compartida activa." : "Modo local: configurá Supabase para compartir publicaciones.");
    } catch (e) {
      setStatus("No se pudo cargar la base compartida: " + (e.message || "Revisá Supabase."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); }, []);

  const approved = useMemo(() => books.filter((b) => b.status === "approved"), [books]);
  const pending = useMemo(() => books.filter((b) => b.status === "pending"), [books]);
  const subjects = ["Todos", ...new Set(approved.map((b) => b.subject).filter(Boolean))];
  const shown = approved.filter((b) => {
    const text = `${b.title} ${b.description} ${b.grade} ${b.subject} ${b.location}`.toLowerCase();
    return text.includes(query.toLowerCase()) && (subject === "Todos" || b.subject === subject);
  });

  function setField(name, value) {
    setError("");
    setForm((old) => ({ ...old, [name]: value }));
  }

  function addImages(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    if (form.images.length + files.length > MAX_PHOTOS) {
      setError(`Podés subir como máximo ${MAX_PHOTOS} fotos.`);
      return;
    }
    if (files.some((file) => !file.type.startsWith("image/"))) {
      setError("Todos los archivos deben ser imágenes.");
      return;
    }
    Promise.all(files.map((file) => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    }))).then((images) => setForm((old) => ({ ...old, images: [...old.images, ...images] })));
  }

  async function submitBook(e) {
    e.preventDefault();
    if (!form.title || !form.description || !form.price || !form.seller || !form.contact || !form.images.length) {
      setError("Completá título, descripción, precio, vendedor, contacto y al menos una foto.");
      return;
    }
    try {
      const saved = await saveBook(buildBook(form));
      setBooks((old) => [saved, ...old]);
      setForm(emptyForm);
      setShowForm(false);
      setStatus("Publicación enviada a moderación. Se verá cuando el administrador la apruebe.");
    } catch (err) {
      setError("No se pudo guardar la publicación: " + (err.message || "Revisá Supabase."));
    }
  }

  function loginAdmin(e) {
    e.preventDefault();
    if (adminPassword !== ADMIN_PASSWORD) {
      setAdminError("Clave incorrecta.");
      return;
    }
    setIsAdmin(true);
    setShowAdmin(false);
    setAdminPassword("");
    setAdminError("");
  }

  async function moderate(book, nextStatus) {
    if (!confirm(`¿Querés ${nextStatus === "approved" ? "aceptar" : "rechazar"} esta publicación?`)) return;
    const updated = { ...book, status: nextStatus };
    const saved = await updateBook(updated);
    setBooks((old) => old.map((b) => b.id === saved.id ? saved : b));
    setSelected(saved);
  }

  async function remove(bookId) {
    if (!confirm("¿Eliminar esta publicación?")) return;
    await deleteBookRemote(bookId);
    setBooks((old) => old.filter((b) => b.id !== bookId));
    if (selected?.id === bookId) setSelected(null);
  }

  async function submitReview(e) {
    e.preventDefault();
    if (!review.comment.trim()) {
      setReviewError("Agregá un comentario.");
      return;
    }
    const rating = Number(review.rating);
    const updated = {
      ...selected,
      ratingSum: Number(selected.ratingSum || 0) + rating,
      ratingCount: Number(selected.ratingCount || 0) + 1,
      reviews: [{ id: id(), rating, author: review.author || "Comprador anónimo", comment: review.comment, createdAt: new Date().toISOString() }, ...(selected.reviews || [])]
    };
    const saved = await updateBook(updated);
    setBooks((old) => old.map((b) => b.id === saved.id ? saved : b));
    setSelected(saved);
    setReview({ rating: "5", author: "", comment: "" });
    setReviewError("");
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="text-2xl font-black">LibroComunidad</h1>
            <p className="text-sm text-slate-500">Compra y venta de libros escolares usados</p>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            {isAdmin ? <Button variant="outline" onClick={() => setIsAdmin(false)}>Salir admin</Button> : <Button variant="outline" onClick={() => setShowAdmin(true)}>Administrador</Button>}
            <Button variant="outline" onClick={refresh}>Actualizar</Button>
            <Button onClick={() => setShowForm(true)}>Publicar libro</Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10">
        <section className="grid gap-8 rounded-[2rem] bg-white p-6 shadow-sm md:grid-cols-[1.2fr_0.8fr] md:p-10">
          <div>
            <p className="inline-flex rounded-full bg-emerald-100 px-4 py-2 text-sm font-bold text-emerald-800">Comunidad escolar</p>
            <h2 className="mt-5 text-4xl font-black tracking-tight md:text-5xl">Publicaciones moderadas para toda la comunidad.</h2>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-600">Las publicaciones nuevas pasan primero por moderación. El público solo ve lo que el administrador aprueba.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button onClick={() => setShowForm(true)} className="px-6 py-6 text-base">Subir libro</Button>
              <a href="#catalogo"><Button variant="outline" className="px-6 py-6 text-base">Ver catálogo</Button></a>
            </div>
          </div>
          <div className="rounded-[2rem] bg-slate-100 p-6">
            <p className="text-sm font-bold text-slate-500">Estado actual</p>
            <p className="mt-2 text-5xl font-black text-emerald-700">{approved.length}</p>
            <p className="mt-2 text-slate-600">publicaciones aprobadas visibles.</p>
            <div className="mt-6 rounded-2xl bg-white p-4 text-sm text-slate-600">{status}</div>
          </div>
        </section>

        {isAdmin && (
          <section className="mt-8 rounded-[2rem] border border-amber-200 bg-amber-50 p-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h3 className="text-2xl font-black text-amber-950">Panel de administrador</h3>
                <p className="mt-1 text-sm text-amber-900">Aceptá, rechazá o eliminá publicaciones.</p>
              </div>
              <span className="rounded-full bg-white px-4 py-2 text-sm font-bold text-amber-900">{pending.length} pendientes · {approved.length} aprobadas</span>
            </div>
            <div className="mt-5 grid gap-4">
              {books.length === 0 ? <div className="rounded-2xl bg-white p-5 text-sm text-slate-600">No hay publicaciones.</div> : books.map((book) => (
                <div key={book.id} className="grid gap-4 rounded-2xl bg-white p-4 shadow-sm md:grid-cols-[100px_1fr_auto] md:items-center">
                  <img src={cover(book)} alt={book.title} className="h-24 w-full rounded-xl object-cover md:w-24" />
                  <div>
                    <h4 className="font-bold">{book.title}</h4>
                    <p className="line-clamp-2 text-sm text-slate-600">{book.description}</p>
                    <p className="text-sm text-slate-600">{book.seller} · {book.contact}</p>
                    <p className="text-sm text-slate-500">{price(book.price)} · {book.images?.length || 0} foto(s)</p>
                    <span className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-bold ${book.status === "approved" ? "bg-emerald-100 text-emerald-800" : book.status === "declined" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>
                      {book.status === "approved" ? "Aprobada" : book.status === "declined" ? "Rechazada" : "Pendiente"}
                    </span>
                  </div>
                  <div className="grid gap-2">
                    <Button variant="outline" onClick={() => { setSelected(book); setPhoto(0); }}>Ver detalle</Button>
                    {book.status !== "approved" && <Button onClick={() => moderate(book, "approved")}>Aceptar</Button>}
                    {book.status !== "declined" && <Button className="bg-amber-600 hover:bg-amber-700" onClick={() => moderate(book, "declined")}>Rechazar</Button>}
                    <Button className="bg-red-600 hover:bg-red-700" onClick={() => remove(book.id)}>Eliminar</Button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section id="catalogo" className="mt-10">
          <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h3 className="text-3xl font-black">Catálogo</h3>
              <p className="mt-2 text-slate-600">Buscá por libro, descripción, curso, materia o zona.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar" className="rounded-2xl border bg-white px-4 py-3 outline-none focus:ring-4 focus:ring-emerald-200 sm:w-72" />
              <select value={subject} onChange={(e) => setSubject(e.target.value)} className="rounded-2xl border bg-white px-4 py-3 outline-none focus:ring-4 focus:ring-emerald-200">
                {subjects.map((x) => <option key={x}>{x}</option>)}
              </select>
            </div>
          </div>
          {loading ? <div className="rounded-[2rem] bg-white p-10 text-center">Cargando publicaciones...</div> : shown.length === 0 ? (
            <div className="rounded-[2rem] border border-dashed bg-white p-10 text-center">
              <h4 className="text-xl font-bold">Todavía no hay publicaciones aprobadas</h4>
              <p className="mt-2 text-slate-600">Cuando alguien suba un libro y el admin lo apruebe, va a aparecer acá.</p>
              <Button onClick={() => setShowForm(true)} className="mt-5">Publicar libro</Button>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((book) => (
                <article key={book.id} className="overflow-hidden rounded-[1.75rem] bg-white shadow-md">
                  <img src={cover(book)} alt={book.title} className="h-52 w-full object-cover" />
                  <div className="p-5">
                    <div className="mb-3 flex justify-between gap-3">
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{book.condition}</span>
                      <span className="text-xs text-slate-400">{book.location || "Sin zona"}</span>
                    </div>
                    <h4 className="text-lg font-bold">{book.title}</h4>
                    <p className="mt-1 text-sm text-slate-500">{book.grade || "Curso no indicado"} · {book.subject || "Materia no indicada"}</p>
                    <p className="mt-2 text-sm font-bold text-amber-700">{stars(avg(book))} {avg(book) ? avg(book).toFixed(1) : "Sin calificaciones"} ({book.ratingCount || 0})</p>
                    <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-600">{book.description}</p>
                    <p className="mt-4 text-2xl font-black text-emerald-700">{price(book.price)}</p>
                    <Button onClick={() => { setSelected(book); setPhoto(0); }} className="mt-5 w-full bg-slate-900 py-5 hover:bg-slate-800">Ver publicación</Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {showAdmin && (
        <Modal title="Ingreso administrador" onClose={() => setShowAdmin(false)} backLabel="← Volver al inicio">
          <form onSubmit={loginAdmin} className="grid gap-4">
            <p className="text-sm text-slate-600">Ingresá la clave de administrador para moderar publicaciones.</p>
            {adminError && <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{adminError}</div>}
            <Input label="Clave de administrador" type="password" value={adminPassword} onChange={(v) => { setAdminPassword(v); setAdminError(""); }} required />
            <div className="rounded-2xl bg-slate-100 p-4 text-sm text-slate-600">Acceso reservado. La clave no se muestra en pantalla.</div>
            <Button className="bg-slate-900 py-6 hover:bg-slate-800">Entrar como administrador</Button>
          </form>
        </Modal>
      )}

      {showForm && (
        <Modal title="Publicar libro" onClose={() => setShowForm(false)} backLabel="← Volver al catálogo">
          <form onSubmit={submitBook} className="grid gap-3">
            {error && <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>}
            <Input label="Título del libro *" value={form.title} onChange={(v) => setField("title", v)} required />
            <TextArea label="Descripción *" value={form.description} onChange={(v) => setField("description", v)} placeholder="Estado del libro, edición, anotaciones, etc." required />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Curso / año" value={form.grade} onChange={(v) => setField("grade", v)} />
              <Input label="Materia" value={form.subject} onChange={(v) => setField("subject", v)} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-medium">Estado
                <select value={form.condition} onChange={(e) => setField("condition", e.target.value)} className="rounded-2xl border px-4 py-3 outline-none focus:ring-4 focus:ring-emerald-200">
                  <option>Como nuevo</option><option>Muy bueno</option><option>Bueno</option><option>Usado</option>
                </select>
              </label>
              <Input label="Precio *" type="number" min="1" value={form.price} onChange={(v) => setField("price", v)} required />
            </div>
            <Input label="Zona" value={form.location} onChange={(v) => setField("location", v)} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Tu nombre *" value={form.seller} onChange={(v) => setField("seller", v)} required />
              <Input label="Email o WhatsApp *" value={form.contact} onChange={(v) => setField("contact", v)} placeholder="Ej: +54 9 11 1234-5678" required />
            </div>
            <label className="grid gap-2 text-sm font-medium">Fotos reales del libro *
              <input type="file" accept="image/*" multiple onChange={(e) => addImages(e.target.files)} required={form.images.length === 0} className="rounded-2xl border bg-white px-4 py-3" />
              <span className="text-xs text-slate-500">Podés subir entre 1 y {MAX_PHOTOS} fotos. La primera será la portada.</span>
            </label>
            {form.images.length > 0 && (
              <div className="rounded-2xl border bg-slate-50 p-3">
                <p className="mb-3 text-sm font-bold">Fotos cargadas: {form.images.length}/{MAX_PHOTOS}</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {form.images.map((img, i) => (
                    <div key={i} className="relative overflow-hidden rounded-xl border bg-white">
                      <img src={img} alt="" className="h-28 w-full object-cover" />
                      <button type="button" onClick={() => setForm((old) => ({ ...old, images: old.images.filter((_, index) => index !== i) }))} className="absolute right-2 top-2 rounded-full bg-white px-2 py-1 text-xs font-bold text-red-600 shadow">Quitar</button>
                      {i === 0 && <span className="absolute bottom-2 left-2 rounded-full bg-emerald-600 px-2 py-1 text-xs font-bold text-white">Portada</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
            <Button className="py-6">Publicar libro</Button>
          </form>
        </Modal>
      )}

      {selected && (
        <Modal title="Detalle de publicación" onClose={() => setSelected(null)} wide backLabel="← Volver al catálogo">
          <div>
            <Button variant="outline" onClick={() => setSelected(null)} className="mb-5">← Volver al listado</Button>
            <div className="grid gap-6 md:grid-cols-[1.1fr_0.9fr]">
              <div>
                <img src={selected.images?.[photo] || cover(selected)} alt={selected.title} className="h-72 w-full rounded-2xl object-cover md:h-96" />
                {selected.images?.length > 1 && (
                  <div className="mt-3 grid grid-cols-5 gap-2">
                    {selected.images.map((img, i) => <button key={i} onClick={() => setPhoto(i)} className={`overflow-hidden rounded-xl border-2 ${i === photo ? "border-emerald-600" : "border-transparent"}`}><img src={img} className="h-16 w-full object-cover" /></button>)}
                  </div>
                )}
              </div>
              <div className="space-y-4">
                <div>
                  <div className="mb-3 flex flex-wrap gap-2">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">{selected.condition}</span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">{selected.location || "Sin zona"}</span>
                    {isAdmin && <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">{selected.status}</span>}
                  </div>
                  <h3 className="text-3xl font-black">{selected.title}</h3>
                  <p className="mt-2 text-sm text-slate-500">{selected.grade || "Curso no indicado"} · {selected.subject || "Materia no indicada"}</p>
                  <p className="mt-4 text-3xl font-black text-emerald-700">{price(selected.price)}</p>
                  <div className="mt-3 rounded-2xl bg-amber-50 p-4 text-amber-900">
                    <p className="text-2xl font-black">{stars(avg(selected))}</p>
                    <p className="text-sm font-bold">Reputación: {avg(selected) ? avg(selected).toFixed(1) : "Sin calificaciones"} · {selected.ratingCount || 0}</p>
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-100 p-4"><h4 className="font-bold">Descripción</h4><p className="mt-2 whitespace-pre-line leading-7">{selected.description}</p></div>
                <div className="rounded-2xl bg-slate-100 p-4"><h4 className="font-bold">Vendedor</h4><p>{selected.seller}</p><p className="text-sm text-slate-600">Contacto: {selected.contact}</p></div>
                <div className="grid gap-3">
                  {isPhone(selected.contact) && <a href={whatsapp(selected)} target="_blank" rel="noreferrer" className="block rounded-2xl bg-green-600 px-5 py-4 text-center font-bold text-white hover:bg-green-700">Enviar mensaje por WhatsApp</a>}
                  {isEmail(selected.contact) && <a href={`mailto:${selected.contact}`} className="block rounded-2xl bg-emerald-600 px-5 py-4 text-center font-bold text-white hover:bg-emerald-700">Contactar por email</a>}
                </div>
                <div className="rounded-2xl bg-slate-100 p-4">
                  <h4 className="font-bold">Calificar vendedor</h4>
                  <form onSubmit={submitReview} className="mt-3 grid gap-3">
                    {reviewError && <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{reviewError}</div>}
                    <label className="grid gap-1 text-sm font-medium">Estrellas
                      <select value={review.rating} onChange={(e) => setReview((old) => ({ ...old, rating: e.target.value }))} className="rounded-2xl border bg-white px-4 py-3">
                        <option value="5">★★★★★ Excelente</option><option value="4">★★★★☆ Muy bueno</option><option value="3">★★★☆☆ Bueno</option><option value="2">★★☆☆☆ Regular</option><option value="1">★☆☆☆☆ Malo</option>
                      </select>
                    </label>
                    <Input label="Tu nombre" value={review.author} onChange={(v) => setReview((old) => ({ ...old, author: v }))} placeholder="Opcional" />
                    <TextArea label="Comentario *" value={review.comment} onChange={(v) => setReview((old) => ({ ...old, comment: v }))} required />
                    <Button className="bg-amber-600 py-5 hover:bg-amber-700">Enviar calificación</Button>
                  </form>
                </div>
                {selected.reviews?.length > 0 && <div className="rounded-2xl bg-slate-100 p-4"><h4 className="font-bold">Opiniones</h4>{selected.reviews.slice(0, 5).map((r) => <div key={r.id} className="mt-3 rounded-2xl bg-white p-3"><p className="font-bold text-amber-700">{stars(r.rating)} · {r.author}</p><p>{r.comment}</p></div>)}</div>}
                {isAdmin && <div className="grid gap-3 rounded-2xl bg-amber-50 p-4"><h4 className="font-bold">Moderación</h4>{selected.status !== "approved" && <Button onClick={() => moderate(selected, "approved")}>Aceptar publicación</Button>}{selected.status !== "declined" && <Button className="bg-amber-600 hover:bg-amber-700" onClick={() => moderate(selected, "declined")}>Rechazar publicación</Button>}<Button className="bg-red-600 hover:bg-red-700" onClick={() => remove(selected.id)}>Eliminar publicación</Button></div>}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
