import { createSlice } from "@reduxjs/toolkit";

const readUser = () => {
  try {
    const raw = localStorage.getItem("kx_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const initialState = {
  token: localStorage.getItem("kx_token") || null,
  user: readUser(),
  ready: false
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setSession(state, action) {
      const { token, user } = action.payload;
      state.token = token || state.token;
      if (user) state.user = user;
      if (token) localStorage.setItem("kx_token", token);
      if (user) localStorage.setItem("kx_user", JSON.stringify(user));
      state.ready = true;
    },
    setUser(state, action) {
      state.user = action.payload;
      if (action.payload) localStorage.setItem("kx_user", JSON.stringify(action.payload));
    },
    setReady(state, action) {
      state.ready = action.payload;
    },
    clearSession(state) {
      state.token = null;
      state.user = null;
      state.ready = true;
      localStorage.removeItem("kx_token");
      localStorage.removeItem("kx_user");
    }
  }
});

export const { setSession, setUser, setReady, clearSession } = authSlice.actions;
export const selectUser = (state) => state.auth.user;
export const selectToken = (state) => state.auth.token;
export const selectIsAuthed = (state) => Boolean(state.auth.token && state.auth.user);
export const selectIsAdmin = (state) => state.auth.user?.role === "admin";
export default authSlice.reducer;
