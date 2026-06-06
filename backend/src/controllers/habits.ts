import { Router, Response } from 'express';
import { HabitLog, Streak } from '../models.js';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth.js';
import { Logger } from '../utils/logger.js';

const router = Router();

// Helper function to update streak upon logging a habit
async function updateStreak(userId: string, dateLogged: Date) {
  try {
    let streak = await Streak.findOne({ userId });
    if (!streak) {
      streak = new Streak({ userId, currentStreak: 0, bestStreak: 0, lastLogDate: null });
    }

    const todayStr = dateLogged.toISOString().split('T')[0];
    
    if (!streak.lastLogDate) {
      streak.currentStreak = 1;
      streak.bestStreak = 1;
      streak.lastLogDate = new Date(todayStr);
    } else {
      const lastLogStr = streak.lastLogDate.toISOString().split('T')[0];
      const diffTime = new Date(todayStr).getTime() - new Date(lastLogStr).getTime();
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        // Logged exactly the next day
        streak.currentStreak += 1;
        if (streak.currentStreak > streak.bestStreak) {
          streak.bestStreak = streak.currentStreak;
        }
        streak.lastLogDate = new Date(todayStr);
      } else if (diffDays > 1) {
        // Missed a day
        streak.currentStreak = 1;
        streak.lastLogDate = new Date(todayStr);
      } else if (diffDays < 0) {
        // Logged a past date; ignore for streak incrementing but keep best
      }
      // If diffDays === 0, logged today already. Streak remains the same.
    }

    await streak.save();
    Logger.info(`Updated streak for user ${userId}: current=${streak.currentStreak}, best=${streak.bestStreak}`);
  } catch (error) {
    Logger.error(`Failed to update streak for user ${userId}`, error);
  }
}

// POST /api/habits - Create a habit log
router.post('/', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const { type, amount, unit, date, notes } = req.body;
  const userId = req.user?.id;

  if (!type || amount === undefined || !unit) {
    return res.status(400).json({ error: 'Type, amount, and unit are required fields' });
  }

  try {
    const parsedDate = date ? new Date(date) : new Date();

    const newLog = new HabitLog({
      userId,
      type,
      amount,
      unit,
      date: parsedDate,
      notes
    });

    const savedLog = await newLog.save();
    Logger.info(`HabitLog created by user ${userId}: type=${type}, amount=${amount}`);

    // Update the user's streak
    await updateStreak(userId!, parsedDate);

    return res.status(201).json(savedLog);
  } catch (error: any) {
    Logger.error('Failed to create habit log', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/habits - Retrieve all logs for user
router.get('/', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user?.id;
  try {
    const logs = await HabitLog.find({ userId }).sort({ date: -1 });
    return res.status(200).json(logs);
  } catch (error: any) {
    Logger.error(`Failed to fetch habit logs for user ${userId}`, error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/habits/:id - Update a habit log
router.put('/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;
  const { type, amount, unit, date, notes } = req.body;

  try {
    const log = await HabitLog.findOne({ _id: id, userId });
    if (!log) {
      return res.status(404).json({ error: 'Habit log not found or unauthorized' });
    }

    if (type) log.type = type;
    if (amount !== undefined) log.amount = amount;
    if (unit) log.unit = unit;
    if (date) log.date = new Date(date);
    if (notes !== undefined) log.notes = notes;

    const updatedLog = await log.save();
    Logger.info(`HabitLog ${id} updated by user ${userId}`);
    return res.status(200).json(updatedLog);
  } catch (error: any) {
    Logger.error(`Failed to update habit log ${id}`, error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/habits/:id - Delete a habit log
router.delete('/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  try {
    const result = await HabitLog.deleteOne({ _id: id, userId });
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Habit log not found or unauthorized' });
    }
    Logger.info(`HabitLog ${id} deleted by user ${userId}`);
    return res.status(200).json({ message: 'Entry deleted successfully' });
  } catch (error: any) {
    Logger.error(`Failed to delete habit log ${id}`, error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/habits/stats - Retrieve dashboard statistics
router.get('/stats', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user?.id;

  try {
    // Define start and end of "today" in local/UTC time
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const logsToday = await HabitLog.find({
      userId,
      date: { $gte: startOfToday, $lte: endOfToday }
    });

    let waterLogged = 0;
    let sleepLogged = 0;
    let exerciseLogged = 0;

    logsToday.forEach((log) => {
      if (log.type === 'water') {
        waterLogged += log.amount;
      } else if (log.type === 'sleep') {
        sleepLogged += log.amount;
      } else if (log.type === 'exercise') {
        exerciseLogged += log.amount;
      }
    });

    // If sleep hours log is missing from today, check yesterday's logs too (since sleep spans nights)
    if (sleepLogged === 0) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const startOfYesterday = new Date(yesterday);
      startOfYesterday.setHours(0, 0, 0, 0);
      const endOfYesterday = new Date(yesterday);
      endOfYesterday.setHours(23, 59, 59, 999);

      const yesterdaySleep = await HabitLog.findOne({
        userId,
        type: 'sleep',
        date: { $gte: startOfYesterday, $lte: endOfYesterday }
      });
      if (yesterdaySleep) {
        sleepLogged = yesterdaySleep.amount;
      }
    }

    // Get user streak details
    let streak = await Streak.findOne({ userId });
    if (!streak) {
      streak = new Streak({ userId, currentStreak: 0, bestStreak: 0, lastLogDate: null });
      await streak.save();
    }

    // Check if the streak has expired (i.e. more than 1 day has passed since lastLogDate)
    if (streak.lastLogDate) {
      const todayStr = new Date().toISOString().split('T')[0];
      const lastLogStr = streak.lastLogDate.toISOString().split('T')[0];
      const diffTime = new Date(todayStr).getTime() - new Date(lastLogStr).getTime();
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays > 1) {
        streak.currentStreak = 0; // reset streak but maintain bestStreak
        await streak.save();
      }
    }

    return res.status(200).json({
      waterToday: waterLogged,
      sleepToday: sleepLogged,
      exerciseToday: exerciseLogged,
      streak: {
        currentStreak: streak.currentStreak,
        bestStreak: streak.bestStreak
      }
    });
  } catch (error: any) {
    Logger.error(`Failed to aggregate stats for user ${userId}`, error);
    return res.status(500).json({ error: 'Server error' });
  }
});

export default router;
