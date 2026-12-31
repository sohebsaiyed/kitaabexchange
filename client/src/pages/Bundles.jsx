import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Layers, Plus, X } from "lucide-react";
import BundleCard from "../components/BundleCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Modal from "../components/Modal.jsx";
import Field from "../components/Field.jsx";
import { api } from "../api/index.js";
import { inr } from "../lib/format.js";
import { pushToast } from "../app/uiSlice.js";
import { selectIsAuthed } from "../app/authSlice.js";

export default function Bundles() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const isAuthed = useSelector(selectIsAuthed);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [selected, setSelected] = useState([]);

  const bundles = useQuery({ queryKey: ["bundles"], queryFn: () => api.listBundles({}) });
  const myBooks = useQuery({ queryKey: ["my-books"], queryFn: api.myBooks, enabled: isAuthed && open });

  const available = (myBooks.data?.items || []).filter((book) => book.status === "available");
  const listTotal = available.filter((book) => selected.includes(book.id)).reduce((sum, book) => sum + book.price, 0);

  const create = useMutation({
    mutationFn: () => api.createBundle({ title, description, bookIds: selected, price: Number(price) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bundles"] });
      dispatch(pushToast({ title: "Bundle published", body: "It is now visible to every student." }));
      setOpen(false);
      setTitle("");
      setDescription("");
      setPrice("");
      setSelected([]);
    },
    onError: (error) => dispatch(pushToast({ title: "Could not create bundle", body: error.message, tone: "error" }))
  });

  const toggle = (id) =>
    setSelected((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));

  return (
    <div className="kx-shell pt-4">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kx-eyebrow">Bundles</p>
          <h1 className="kx-page-title mt-1.5">Bundle deals</h1>
          <p className="mt-1.5 text-[12.5px] text-ink-500">Full semester sets from one seller, one pickup, one price.</p>
        </div>
        <button
          type="button"
          className="kx-btn-primary"
          onClick={() => {
            if (!isAuthed) return navigate("/login?next=/bundles");
            setOpen(true);
          }}
        >
          <Plus size={14} /> Create a bundle
        </button>
      </header>

      <div className="mt-8">
        {bundles.isLoading ? (
          <div className="grid gap-4 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="rounded-card border border-ink-100 bg-white p-5">
                <div className="kx-skeleton h-20 w-14 rounded-cover" />
                <div className="mt-4 space-y-2">
                  <div className="kx-skeleton h-4 w-2/3" />
                  <div className="kx-skeleton h-3 w-full" />
                  <div className="kx-skeleton h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : bundles.data?.items?.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {bundles.data.items.map((bundle) => (
              <BundleCard key={bundle.id} bundle={bundle} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Layers}
            title="No bundles yet"
            description="Have two or three books from the same semester? Bundle them and sell the set in one go."
            action={
              <button type="button" className="kx-btn-primary" onClick={() => setOpen(true)}>
                Create a bundle
              </button>
            }
          />
        )}
      </div>

      <div className="mt-12 grid gap-6 border-t border-ink-100 pt-8 sm:grid-cols-3">
        {[
          { title: "One pickup", body: "Meet the seller once and take the whole semester home." },
          { title: "Better price", body: "Sellers price a set below the total of the individual listings." },
          { title: "Same syllabus", body: "Every bundle is tagged with semester and course, so nothing is wasted." }
        ].map((item) => (
          <div key={item.title}>
            <p className="font-display text-[16px] text-ink-900">{item.title}</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-ink-500">{item.body}</p>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create a bundle" size="lg">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (selected.length < 2) {
              dispatch(pushToast({ title: "Pick at least two books", tone: "error" }));
              return;
            }
            create.mutate();
          }}
        >
          <Field label="Bundle name" htmlFor="bundle-title">
            <input
              id="bundle-title"
              className="kx-input"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="BCA Sem 4 complete set"
            />
          </Field>
          <Field label="Description" htmlFor="bundle-description">
            <textarea
              id="bundle-description"
              className="kx-input min-h-[72px] resize-y"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="All three books, pickup from the college canteen."
            />
          </Field>

          <div>
            <p className="kx-label">Pick your books</p>
            {myBooks.isLoading ? <p className="text-[11px] text-ink-400">Loading your listings</p> : null}
            {!myBooks.isLoading && available.length < 2 ? (
              <p className="rounded-xl bg-sand px-3 py-2 text-[10.5px] text-ink-600">
                You need at least two available listings.{" "}
                <Link to="/sell" className="underline">
                  Sell a book
                </Link>{" "}
                first.
              </p>
            ) : null}
            <div className="mt-2 max-h-52 space-y-1.5 overflow-y-auto">
              {available.map((book) => (
                <label
                  key={book.id}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-[11.5px] transition ${
                    selected.includes(book.id) ? "border-ink-900 bg-shell" : "border-ink-100 hover:border-ink-300"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(book.id)}
                    onChange={() => toggle(book.id)}
                    className="h-3.5 w-3.5 accent-ink-900"
                  />
                  <span className="min-w-0 flex-1 truncate font-medium text-ink-800">{book.title}</span>
                  <span className="text-ink-400">{inr(book.price)}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
            <Field label="Bundle price (₹)" hint={listTotal ? `Separately these cost ${inr(listTotal)}` : "Pick books first"}>
              <input
                type="number"
                className="kx-input"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                placeholder={listTotal ? String(Math.round(listTotal * 0.88)) : "780"}
              />
            </Field>
            <div className="flex items-end">
              <p className="text-[11px] leading-relaxed text-ink-500">
                {price && listTotal && Number(price) < listTotal
                  ? `Buyer saves ${inr(listTotal - Number(price))} against buying separately.`
                  : "Bundle price must be lower than the total."}
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" className="kx-btn-ghost" onClick={() => setOpen(false)}>
              <X size={13} /> Cancel
            </button>
            <button type="submit" className="kx-btn-primary" disabled={create.isPending}>
              {create.isPending ? "Creating" : "Publish bundle"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
