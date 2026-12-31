import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  Heart,
  MessageCircle,
  Search,
  X,
  LogOut,
  LayoutDashboard,
  Plus,
  User as UserIcon,
  FileText,
  Home,
  Layers,
  Bookmark
  Bell,
} from "lucide-react";
import Avatar from "./Avatar.jsx";
import SearchBar from "./SearchBar.jsx";
import { api } from "../api/index.js";
import { clearSession, selectIsAuthed, selectUser } from "../app/authSlice.js";
import { inr } from "../lib/format.js";

function useDebounced(value, delay = 250) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

const railItems = [
  { to: "/", label: "Home", icon: Home },
  { to: "/books", label: "Books", icon: BookOpen },
  { to: "/notes", label: "Notes", icon: FileText },
  { to: "/bundles", label: "Bundles", icon: Layers },
  { to: "/chats", label: "Chats", icon: MessageCircle, badge: "unread" },
  { to: "/wishlist", label: "Saved", icon: Bookmark }
];

function Brand({ compact = false }) {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="ShelfShare home">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-coral-500 font-display text-[17px] leading-none text-white">
        S
      </span>
      {!compact ? (
        <span className="font-display text-[18px] tracking-tight text-ink-900">ShelfShare</span>
      ) : null}
    </Link>
  );
}

function useChatBadge() {
  const isAuthed = useSelector(selectIsAuthed);
  const chats = useQuery({
    queryKey: ["chats"],
    queryFn: api.listChats,
    enabled: isAuthed,
    refetchInterval: 45000
  });
  return chats.data?.unreadTotal || 0;
}

/** Unread alerts: a book a student asked for is now listed, or an offer moved. */
function useAlertBadge() {
  const isAuthed = useSelector(selectIsAuthed);
  const alerts = useQuery({
    queryKey: ["notifications", "badge"],
    queryFn: api.notifications,
    enabled: isAuthed,
    refetchInterval: 60000
  });
  return alerts.data?.unread || 0;
}

export function SideRail() {
  const user = useSelector(selectUser);
  const isAuthed = useSelector(selectIsAuthed);
  const unread = useChatBadge();
  const wishlistCount = user?.wishlistCount || 0;
  const [menuOpen, setMenuOpen] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const menuRef = useRef(null);

  useEffect(() => {
    const onClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const signOut = () => {
    dispatch(clearSession());
    setMenuOpen(false);
    navigate("/");
  };

  const badgeFor = (item) => {
    if (item.badge === "unread") return unread;
    if (item.to === "/wishlist") return wishlistCount;
    return 0;
  };

  return (
    <aside className="fixed left-0 top-0 z-40 hidden h-screen w-[88px] flex-col items-center border-r border-ink-100 bg-paper py-6 lg:flex">
      <Brand compact />

      <nav className="mt-10 flex flex-1 flex-col items-center gap-1.5">
        {railItems.map((item) => {
          const Icon = item.icon;
          const badge = badgeFor(item);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              title={item.label}
              aria-label={item.label}
              className={({ isActive }) => `kx-rail-link ${isActive ? "kx-rail-link-active" : ""}`}
            >
              <Icon size={20} strokeWidth={1.6} />
              {badge ? (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-coral-500 px-1 text-[9px] font-semibold text-white ring-2 ring-paper">
                  {badge}
                </span>
              ) : null}
            </NavLink>
          );
        })}

        <span className="my-2 h-px w-7 bg-ink-100" />

        <NavLink
          to="/sell"
          title="Sell a book"
          aria-label="Sell a book"
          className={({ isActive }) => `kx-rail-link ${isActive ? "kx-rail-link-active" : ""}`}
        >
          <Plus size={20} strokeWidth={1.7} />
        </NavLink>

        {user?.role === "admin" ? (
          <NavLink
            to="/admin"
            title="Admin console"
            aria-label="Admin console"
            className={({ isActive }) => `kx-rail-link ${isActive ? "kx-rail-link-active" : ""}`}
          >
            <LayoutDashboard size={20} strokeWidth={1.6} />
          </NavLink>
        ) : null}
      </nav>

      <div className="relative" ref={menuRef}>
        {isAuthed ? (
          <>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="flex h-11 w-11 items-center justify-center rounded-full ring-1 ring-ink-100 transition hover:ring-ink-300"
              aria-label="Account menu"
              aria-expanded={menuOpen}
            >
              <Avatar name={user?.name} color={user?.avatarColor} size="sm" />
            </button>
            {menuOpen ? (
              <div className="absolute bottom-0 left-14 z-50 w-56 overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-pop">
                <div className="border-b border-ink-50 px-4 py-3">
                  <p className="truncate text-[13px] font-medium text-ink-900">{user?.name}</p>
                  <p className="truncate text-[11px] text-ink-400">{user?.email}</p>
                </div>
                <Link
                  to="/profile"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 px-4 py-2.5 text-[12.5px] text-ink-700 hover:bg-ink-50"
                >
                  <UserIcon size={14} /> Profile and listings
                </Link>
                <button
                  type="button"
                  onClick={signOut}
                  className="flex w-full items-center gap-2 border-t border-ink-50 px-4 py-2.5 text-left text-[12.5px] text-coral-600 hover:bg-coral-50"
                >
                  <LogOut size={14} /> Sign out
                </button>
              </div>
            ) : null}
          </>
        ) : (
          <Link
            to="/login"
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink-400 transition hover:text-ink-900"
            title="Sign in"
            aria-label="Sign in"
          >
            <UserIcon size={20} strokeWidth={1.6} />
          </Link>
        )}
      </div>
    </aside>
  );
}

export default function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector(selectUser);
  const isAuthed = useSelector(selectIsAuthed);
  const unread = useChatBadge();
  const alerts = useAlertBadge();
  const [query, setQuery] = useState("");
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const boxRef = useRef(null);
  const debouncedQuery = useDebounced(query, 220);

  const suggestions = useQuery({
    queryKey: ["books", "suggest", debouncedQuery],
    queryFn: () => api.listBooks({ search: debouncedQuery, limit: 5, page: 1 }),
    enabled: debouncedQuery.trim().length >= 2,
    staleTime: 20000
  });

  useEffect(() => {
    setSuggestOpen(false);
    setMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (event) => {
      if (boxRef.current && !boxRef.current.contains(event.target)) setSuggestOpen(false);
      if (!event.target.closest?.("[data-avatar-menu]")) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const results = useMemo(() => suggestions.data?.items?.slice(0, 5) || [], [suggestions.data]);

  const signOut = () => {
    dispatch(clearSession());
    navigate("/");
  };

  const submitSearch = (value) => {
    if (!value.trim()) return;
    navigate(`/books?q=${encodeURIComponent(value.trim())}`);
    setQuery("");
    setSuggestOpen(false);
    setSearchOpen(false);
  };

  const searchField = (
    <div className="relative w-full" ref={boxRef}>
      <SearchBar
        value={query}
        onChange={(value) => {
          setQuery(value);
          setSuggestOpen(true);
        }}
        onSubmit={submitSearch}
        placeholder="Search book name, author, edition ..."
      />
      {suggestOpen && query.trim().length >= 2 ? (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-pop">
          {suggestions.isLoading ? (
            <p className="px-4 py-3 text-[11.5px] text-ink-400">Searching</p>
          ) : results.length ? (
            results.map((book) => (
              <button
                key={book.id}
                type="button"
                onClick={() => {
                  navigate(`/books/${book.id}`);
                  setQuery("");
                  setSuggestOpen(false);
                  setSearchOpen(false);
                }}
                className="flex w-full items-center justify-between gap-3 border-b border-ink-50 px-4 py-2.5 text-left last:border-0 hover:bg-ink-50"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[12px] font-medium text-ink-900">{book.title}</span>
                  <span className="block truncate text-[10.5px] text-ink-400">
                    {book.author}
                    {book.category === "general" ? ` · ${book.genre || "General"}` : ` · Sem ${book.semester}`}
                  </span>
                </span>
                <span className="shrink-0 text-[11.5px] font-semibold text-ink-700">{inr(book.price)}</span>
              </button>
            ))
          ) : (
            <p className="px-4 py-3 text-[11.5px] text-ink-400">No book matched "{query}"</p>
          )}
        </div>
      ) : null}
    </div>
  );

  return (
    <header className="sticky top-0 z-30 bg-paper/90 backdrop-blur-md">
      <div className="kx-shell flex h-[70px] items-center gap-4">
        <div className="lg:hidden">
          <Brand />
        </div>

        <div className="hidden max-w-[380px] flex-1 lg:block">{searchField}</div>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSearchOpen((open) => !open)}
            className="rounded-full p-2.5 text-ink-500 transition hover:bg-ink-50 hover:text-ink-900 lg:hidden"
            aria-label="Search"
          >
            {searchOpen ? <X size={19} strokeWidth={1.7} /> : <Search size={19} strokeWidth={1.7} />}
          </button>

          <Link
            to="/wishlist"
            className="relative hidden rounded-full p-2.5 text-ink-500 transition hover:bg-ink-50 hover:text-ink-900 sm:block"
            aria-label="Alerts"
          >
            <Bell size={19} strokeWidth={1.7} />
            {alerts ? (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-coral-500 px-1 text-[9px] font-semibold text-white">
                {alerts}
              </span>
            ) : null}
          </Link>

          <Link
            to="/wishlist"
            className="relative hidden rounded-full p-2.5 text-ink-500 transition hover:bg-ink-50 hover:text-ink-900 sm:block lg:hidden"
            aria-label="Wishlist"
          >
            <Heart size={19} strokeWidth={1.7} />
            {user?.wishlistCount ? (
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-coral-500" />
            ) : null}
          </Link>

          <Link
            to="/chats"
            className="relative rounded-full p-2.5 text-ink-500 transition hover:bg-ink-50 hover:text-ink-900"
            aria-label="Chats"
          >
            <MessageCircle size={19} strokeWidth={1.7} />
            {unread ? (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-coral-500 px-1 text-[9px] font-semibold text-white">
                {unread}
              </span>
            ) : null}
          </Link>

          <Link to="/sell" className="kx-btn-primary kx-btn-sm ml-1 hidden whitespace-nowrap sm:inline-flex">
            <Plus size={14} strokeWidth={2} />
            Sell a book
          </Link>

          {isAuthed ? (
            <div className="relative ml-1 lg:hidden" data-avatar-menu>
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className="flex items-center rounded-full p-0.5 transition hover:bg-ink-50"
                aria-label="Account menu"
                aria-expanded={menuOpen}
              >
                <Avatar name={user?.name} color={user?.avatarColor} size="sm" />
              </button>
              {menuOpen ? (
                <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-pop">
                  <div className="border-b border-ink-50 px-4 py-3">
                    <p className="truncate text-[13px] font-medium text-ink-900">{user?.name}</p>
                    <p className="truncate text-[11px] text-ink-400">{user?.email}</p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2.5 text-[12.5px] text-ink-700 hover:bg-ink-50"
                  >
                    <UserIcon size={14} /> Profile and my listings
                  </Link>
                  {user?.role === "admin" ? (
                    <Link
                      to="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-[12.5px] text-ink-700 hover:bg-ink-50"
                    >
                      <LayoutDashboard size={14} /> Admin console
                    </Link>
                  ) : null}
                  <button
                    type="button"
                    onClick={signOut}
                    className="flex w-full items-center gap-2 border-t border-ink-50 px-4 py-2.5 text-left text-[12.5px] text-coral-600 hover:bg-coral-50"
                  >
                    <LogOut size={14} /> Sign out
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <Link to="/login" className="kx-btn-ghost kx-btn-sm ml-1 whitespace-nowrap lg:hidden">
              Sign in
            </Link>
          )}
        </div>
      </div>

      {searchOpen ? (
        <div className="kx-shell pb-3 lg:hidden">{searchField}</div>
      ) : null}
    </header>
  );
}

export function MobileTabBar() {
  const unread = useChatBadge();
  const items = [
    { to: "/", label: "Home", icon: Home },
    { to: "/books", label: "Books", icon: BookOpen },
    { to: "/notes", label: "Notes", icon: FileText },
    { to: "/chats", label: "Chats", icon: MessageCircle, badge: unread },
    { to: "/wishlist", label: "Saved", icon: Bookmark }
  ];

  return (
    <nav className="kx-safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-ink-100 bg-paper/95 backdrop-blur lg:hidden">
      <div className="grid grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `relative flex flex-col items-center gap-1 py-2.5 text-[9.5px] font-medium uppercase tracking-[0.08em] transition ${
                  isActive ? "text-coral-600" : "text-ink-400"
                }`
              }
            >
              <Icon size={19} strokeWidth={1.7} />
              {item.badge ? (
                <span className="absolute right-[26%] top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-coral-500 px-1 text-[8px] font-semibold text-white">
                  {item.badge}
                </span>
              ) : null}
              {item.label}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
