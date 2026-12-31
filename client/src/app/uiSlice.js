import { createSlice, nanoid } from "@reduxjs/toolkit";

const initialState = {
  toasts: [],
  chat: { open: false, bookId: null, threadId: null },
  mobileMenu: false
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    pushToast: {
      reducer(state, action) {
        state.toasts.push(action.payload);
      },
      prepare(payload) {
        return { payload: { id: nanoid(), tone: "success", ...payload } };
      }
    },
    dismissToast(state, action) {
      state.toasts = state.toasts.filter((toast) => toast.id !== action.payload);
    },
    openChat(state, action) {
      state.chat = {
        open: true,
        bookId: action.payload?.bookId || null,
        threadId: action.payload?.threadId || null
      };
    },
    setChatThread(state, action) {
      state.chat.threadId = action.payload;
    },
    closeChat(state) {
      state.chat = { open: false, bookId: null, threadId: null };
    },
    setMobileMenu(state, action) {
      state.mobileMenu = action.payload;
    }
  }
});

export const { pushToast, dismissToast, openChat, setChatThread, closeChat, setMobileMenu } = uiSlice.actions;
export default uiSlice.reducer;
