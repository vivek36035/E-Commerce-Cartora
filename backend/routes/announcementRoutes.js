import express from 'express';
import Announcement from '../models/Announcement.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

// @desc    Get latest announcements (shown in Customer notification bell)
// @route   GET /api/announcements
// @access  Public
router.get('/', async (_req, res, next) => {
  try {
    const announcements = await Announcement.find().sort({ createdAt: -1 }).limit(10);
    res.json({ success: true, announcements });
  } catch (error) {
    next(error);
  }
});

// @desc    Publish a new announcement (Admin only)
// @route   POST /api/announcements
// @access  Private/Admin
router.post('/', protect, adminOnly, async (req, res, next) => {
  try {
    const title = String(req.body.title || '').trim();
    const message = String(req.body.message || '').trim();
    if (!title || !message) {
      res.status(400);
      throw new Error('Both title and message are required');
    }
    const announcement = await Announcement.create({
      title,
      message,
      createdBy: req.user._id,
    });
    res.status(201).json({
      success: true,
      message: 'Announcement sent to all customers!',
      announcement,
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Delete an announcement (Admin only)
// @route   DELETE /api/announcements/:id
// @access  Private/Admin
router.delete('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const deleted = await Announcement.findByIdAndDelete(req.params.id);
    if (!deleted) {
      res.status(404);
      throw new Error('Announcement not found');
    }
    res.json({ success: true, message: 'Announcement deleted' });
  } catch (error) {
    next(error);
  }
});

export default router;
