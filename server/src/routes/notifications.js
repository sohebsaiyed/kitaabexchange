import { Router } from "express";
import { Notification } from "../models/Notification.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import { serializeNotification } from "../utils/serialize.js";

const router = Router();
router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const items = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(40);
    const unread = await Notification.countDocuments({ user: req.user._id, read: false });
    res.json({ items: items.map(serializeNotification), unread });
  })
);

router.post(
  "/:id/read",
  asyncHandler(async (req, res) => {
    await Notification.updateOne({ _id: req.params.id, user: req.user._id }, { $set: { read: true } });
    const unread = await Notification.countDocuments({ user: req.user._id, read: false });
    res.json({ ok: true, unread });
  })
);

router.post(
  "/read-all",
  asyncHandler(async (req, res) => {
    await Notification.updateMany({ user: req.user._id, read: false }, { $set: { read: true } });
    res.json({ ok: true, unread: 0 });
  })
);

export default router;
