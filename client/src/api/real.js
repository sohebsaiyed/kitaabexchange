import { http } from "./http.js";

const get = (url, config) => http.get(url, config).then((res) => res.data);
const post = (url, body, config) => http.post(url, body, config).then((res) => res.data);
const patch = (url, body) => http.patch(url, body).then((res) => res.data);
const del = (url) => http.delete(url).then((res) => res.data);

export const api = {
  login: (payload) => post("/auth/login", payload),
  register: (payload) => post("/auth/register", payload),
  me: () => get("/auth/me"),
  updateMe: (payload) => patch("/auth/me", payload),
  verifyEmail: (token) => post("/auth/verify-email", { token }),
  resendVerification: () => post("/auth/resend-verification"),
  demoAccounts: () => get("/auth/demo-accounts"),

  stats: () => get("/stats"),
  colleges: () => get("/colleges"),

  listBooks: (params) => get("/books", { params }),
  bookFacets: () => get("/books/facets"),
  getBook: (id) => get(`/books/${id}`),
  createBook: (payload) => post("/books", payload),
  updateBook: (id, payload) => patch(`/books/${id}`, payload),
  markSold: (id) => post(`/books/${id}/sold`),
  removeBook: (id) => del(`/books/${id}`),
  toggleWishlist: (id) => post(`/books/${id}/wishlist`),
  myBooks: () => get("/books/mine"),
  wishlist: () => get("/books/wishlist"),

  listNotes: (params) => get("/notes", { params }),
  getNote: (id) => get(`/notes/${id}`),
  uploadNote: (formData) =>
    http.post("/notes", formData, { headers: { "Content-Type": "multipart/form-data" } }).then((res) => res.data),
  removeNote: (id) => del(`/notes/${id}`),
  noteDownloadUrl: (id) => `${import.meta.env.VITE_API_URL || "/api"}/notes/${id}/download`,

  listBundles: (params) => get("/bundles", { params }),
  myBundles: () => get("/bundles/mine"),
  createBundle: (payload) => post("/bundles", payload),
  getBundle: (id) => get(`/bundles/${id}`),
  removeBundle: (id) => del(`/bundles/${id}`),

  listChats: () => get("/chats"),
  openChat: (bookId) => post("/chats", { bookId }),
  getChat: (id) => get(`/chats/${id}`),
  sendMessage: (id, text) => post(`/chats/${id}/messages`, { text }),
  markChatRead: (id) => post(`/chats/${id}/read`),

  createReport: (payload) => post("/reports", payload),

  // Make an Offer
  makeOffer: (payload) => post("/offers", payload),
  myOffers: () => get("/offers/mine"),
  bookOffers: (bookId) => get(`/offers/book/${bookId}`),
  respondOffer: (id, payload) => post(`/offers/${id}/respond`, payload),
  acceptCounter: (id) => post(`/offers/${id}/accept-counter`),
  withdrawOffer: (id) => post(`/offers/${id}/withdraw`),

  // Wanted-book requests and the alerts they raise
  listRequests: (params) => get("/requests", { params }),
  createRequest: (payload) => post("/requests", payload),
  requestMatches: (id) => get(`/requests/${id}/matches`),
  closeRequest: (id) => del(`/requests/${id}`),

  notifications: () => get("/notifications"),
  readNotification: (id) => post(`/notifications/${id}/read`),
  readAllNotifications: () => post("/notifications/read-all"),

  // Student ID verification
  submitStudentId: (payload) => post("/auth/student-id", payload),

  adminOverview: () => get("/admin/overview"),
  adminUsers: (params) => get("/admin/users", { params }),
  adminUpdateUser: (id, payload) => patch(`/admin/users/${id}`, payload),
  adminBooks: (params) => get("/admin/books", { params }),
  adminUpdateBook: (id, payload) => patch(`/admin/books/${id}`, payload),
  adminNotes: (params) => get("/admin/notes", { params }),
  adminUpdateNote: (id, payload) => patch(`/admin/notes/${id}`, payload),
  adminReports: (params) => get("/admin/reports", { params }),
  adminReportAction: (id, payload) => patch(`/admin/reports/${id}`, payload),
  adminColleges: () => get("/admin/colleges")
};

export default api;
