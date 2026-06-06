import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Streak } from '../models.js';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth.js';
import { Logger } from '../utils/logger.js';

const router = Router();

// POST /api/auth/register
router.post('/register', async (req: AuthenticatedRequest, res: Response) => {
  const { name, email, password, role } = req.body;

  // Simple validations
  if (!name || !email || !password) {
    Logger.warn('Registration failed: missing required fields');
    return res.status(400).json({ error: 'Please enter all fields' });
  }

  try {
    // Check for existing user
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      Logger.warn(`Registration failed: email ${email} already in use`);
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user
    const newUser = new User({
      name,
      email,
      passwordHash,
      role: role === 'Admin' ? 'Admin' : 'User'
    });

    const savedUser = await newUser.save();

    // Create a streak record for the user
    const newStreak = new Streak({
      userId: savedUser._id,
      currentStreak: 0,
      bestStreak: 0,
      lastLogDate: null
    });
    await newStreak.save();

    Logger.info(`Successfully registered user ${savedUser.name} (${savedUser.email})`);
    return res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: savedUser._id,
        name: savedUser.name,
        email: savedUser.email,
        role: savedUser.role
      }
    });
  } catch (error: any) {
    Logger.error('Error during registration', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/login
router.post('/login', async (req: AuthenticatedRequest, res: Response) => {
  const { email, password, role } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Please enter all fields' });
  }

  try {
    // Check user exists
    const user = await User.findOne({ email });
    if (!user) {
      Logger.warn(`Login failed: user with email ${email} not found`);
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Verify role matches requested login
    if (role && user.role !== role) {
      Logger.warn(`Login failed: role mismatch for ${email}. Expected ${role}, user is ${user.role}`);
      return res.status(400).json({ error: 'Access denied: role mismatch' });
    }

    // Match password
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      Logger.warn(`Login failed: invalid password for ${email}`);
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Sign JWT Token
    const secret = process.env.JWT_SECRET || 'hydrotrack_jwt_secret_key_2026';
    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      secret,
      { expiresIn: '7d' }
    );

    Logger.info(`Successfully logged in user ${user.name} as ${user.role}`);
    return res.status(200).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error: any) {
    Logger.error('Error during login', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/auth/profile (Protected route)
router.get('/profile', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.status(200).json(user);
  } catch (error: any) {
    Logger.error('Error fetching user profile', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

export default router;
