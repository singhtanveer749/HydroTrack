import { Router, Response } from 'express';
import { Challenge } from '../models.js';
import { authMiddleware, adminOnlyMiddleware, AuthenticatedRequest } from '../middleware/auth.js';
import { Logger } from '../utils/logger.js';

const router = Router();

// POST /api/challenges - Create a weekly wellness challenge (Admin only)
router.post('/', authMiddleware, adminOnlyMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const { title, duration } = req.body;
  const adminId = req.user?.id;

  if (!title) {
    return res.status(400).json({ error: 'Challenge title is required' });
  }

  try {
    const newChallenge = new Challenge({
      adminId,
      title,
      duration: duration || 7,
      isActive: true
    });

    const savedChallenge = await newChallenge.save();
    Logger.info(`Admin ${adminId} posted a new challenge: "${title}"`);
    return res.status(201).json(savedChallenge);
  } catch (error: any) {
    Logger.error('Failed to create weekly challenge', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/challenges - Get all active challenges
router.get('/', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const challenges = await Challenge.find({ isActive: true }).sort({ createdAt: -1 });
    return res.status(200).json(challenges);
  } catch (error: any) {
    Logger.error('Failed to fetch challenges', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/challenges/:id - Delete a challenge (Admin only)
router.delete('/:id', authMiddleware, adminOnlyMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const adminId = req.user?.id;

  try {
    const challenge = await Challenge.findById(id);
    if (!challenge) {
      return res.status(404).json({ error: 'Challenge not found' });
    }

    await Challenge.deleteOne({ _id: id });
    Logger.info(`Admin ${adminId} deleted challenge: "${challenge.title}"`);
    return res.status(200).json({ message: 'Challenge deleted successfully' });
  } catch (error: any) {
    Logger.error(`Failed to delete challenge ${id}`, error);
    return res.status(500).json({ error: 'Server error' });
  }
});

export default router;
