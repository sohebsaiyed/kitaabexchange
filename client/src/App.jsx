import { useEffect } from "react";
import { Route, Routes, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useQueryClient } from "@tanstack/react-query";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Home from "./pages/Home.jsx";
import Browse from "./pages/Browse.jsx";
import BookDetail from "./pages/BookDetail.jsx";
import Sell from "./pages/Sell.jsx";
import Notes from "./pages/Notes.jsx";
import Bundles from "./pages/Bundles.jsx";
import Wishlist from "./pages/Wishlist.jsx";
import Chats from "./pages/Chats.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import VerifyEmail from "./pages/VerifyEmail.jsx";
import Profile from "./pages/Profile.jsx";
import Admin from "./pages/Admin.jsx";
import NotFound from "./pages/NotFound.jsx";
import { api } from "./api/index.js";
import { clearSession, selectToken, setUser } from "./app/authSlice.js";

export default function App() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const token = useSelector(selectToken);

  useEffect(() => {
    if (!token) return;
    api
      .me()
      .then((data) => dispatch(setUser(data.user)))
      .catch(() => dispatch(clearSession()));
  }, [token, dispatch]);

  useEffect(() => {
    const onUnauthorised = () => {
      dispatch(clearSession());
      queryClient.clear();
      navigate("/login");
    };
    window.addEventListener("kx:unauthorised", onUnauthorised);
    return () => window.removeEventListener("kx:unauthorised", onUnauthorised);
  }, [dispatch, navigate, queryClient]);

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/books" element={<Browse />} />
        <Route path="/books/:id" element={<BookDetail />} />
        <Route path="/notes" element={<Notes />} />
        <Route path="/bundles" element={<Bundles />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route
          path="/sell"
          element={
            <ProtectedRoute>
              <Sell />
            </ProtectedRoute>
          }
        />
        <Route
          path="/wishlist"
          element={
            <ProtectedRoute>
              <Wishlist />
            </ProtectedRoute>
          }
        />
        <Route
          path="/chats"
          element={
            <ProtectedRoute>
              <Chats />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute adminOnly>
              <Admin />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
