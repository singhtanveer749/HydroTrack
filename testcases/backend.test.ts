import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../server.js';
import { User, HabitLog, Challenge, Streak, PushSubscription, Notification } from '../models.js';
import jwt from 'jsonwebtoken';

vi.mock('../models.js', () => {
  const viMock = (globalThis as any).vi || { fn: () => {} };

  class MockUser {
    static findOne = viMock.fn();
    static findById = viMock.fn();
    _id = 'mock_user_id';
    name = 'Alex Kim';
    email = 'alex@hydrotrack.com';
    role = 'User';
    save = viMock.fn();
    constructor(data: any) {
      Object.assign(this, data);
      this.save = viMock.fn().mockResolvedValue(this);
    }
  }

  class MockHabitLog {
    static find = viMock.fn();
    static findOne = viMock.fn();
    static deleteOne = viMock.fn();
    save = viMock.fn();
    constructor(data: any) {
      Object.assign(this, data);
      this.save = viMock.fn().mockResolvedValue(this);
    }
  }

  class MockChallenge {
    static find = viMock.fn();
    static findById = viMock.fn();
    static deleteOne = viMock.fn();
    static countDocuments = viMock.fn();
    save = viMock.fn();
    constructor(data: any) {
      Object.assign(this, data);
      this.save = viMock.fn().mockResolvedValue(this);
    }
  }

  class MockStreak {
    static findOne = viMock.fn();
    save = viMock.fn();
    constructor(data: any) {
      Object.assign(this, data);
      this.save = viMock.fn().mockResolvedValue(this);
    }
  }

  class MockPushSubscription {
    static findOne = viMock.fn();
    save = viMock.fn();
    constructor(data: any) {
      Object.assign(this, data);
      this.save = viMock.fn().mockResolvedValue(this);
    }
  }

  class MockNotification {
    static countDocuments = viMock.fn();
    save = viMock.fn();
    constructor(data: any) {
      Object.assign(this, data);
      this.save = viMock.fn().mockResolvedValue(this);
    }
  }

  return {
    User: MockUser,
    HabitLog: MockHabitLog,
    Challenge: MockChallenge,
    Streak: MockStreak,
    PushSubscription: MockPushSubscription,
    Notification: MockNotification
  };
});

describe('HydroTrack Backend API Tests', () => {
  const secret = process.env.JWT_SECRET || 'hydrotrack_jwt_secret_key_2026';
  const userToken = jwt.sign({ id: 'mock_user_id', email: 'alex@hydrotrack.com', role: 'User' }, secret);
  const adminToken = jwt.sign({ id: 'mock_admin_id', email: 'priya@hydrotrack.com', role: 'Admin' }, secret);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET / - Base API Check', () => {
    it('should return a running message', async () => {
      const res = await request(app).get('/');
      expect(res.status).toBe(200);
      expect(res.body.message).toContain('HydroTrack API is running');
    });
  });

  describe('Auth Controller API', () => {
    describe('POST /api/auth/register - User Registration', () => {
      it('should return 400 if fields are missing', async () => {
        const res = await request(app)
          .post('/api/auth/register')
          .send({ email: 'test@email.com' });
        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Please enter all fields');
      });

      it('should successfully register a new user', async () => {
        User.findOne = vi.fn().mockResolvedValue(null);
        User.prototype.save = vi.fn().mockImplementation(function(this: any) {
          this._id = 'mock_user_id';
          return Promise.resolve(this);
        });
        
        Streak.prototype.save = vi.fn().mockResolvedValue({});

        const res = await request(app)
          .post('/api/auth/register')
          .send({
            name: 'Alex Kim',
            email: 'alex@hydrotrack.com',
            password: 'password123',
            role: 'User'
          });

        expect(res.status).toBe(201);
        expect(res.body.message).toBe('User registered successfully');
        expect(res.body.user.name).toBe('Alex Kim');
      });
    });

    describe('GET /api/auth/profile - User Profile', () => {
      it('should return 401 if token is missing', async () => {
        const res = await request(app).get('/api/auth/profile');
        expect(res.status).toBe(401);
        expect(res.body.error).toBe('Authorization token missing or invalid');
      });

      it('should return 200 with user details if token is valid', async () => {
        const mockUser = {
          _id: 'mock_user_id',
          name: 'Alex Kim',
          email: 'alex@hydrotrack.com',
          role: 'User'
        };
        User.findById = vi.fn().mockReturnValue({
          select: vi.fn().mockResolvedValue(mockUser)
        } as any);

        const res = await request(app)
          .get('/api/auth/profile')
          .set('Authorization', `Bearer ${userToken}`);

        expect(res.status).toBe(200);
        expect(res.body.email).toBe('alex@hydrotrack.com');
      });
    });
  });

  describe('Habits Controller API', () => {
    describe('POST /api/habits - Create Habit Log', () => {
      it('should return 400 if type, amount or unit is missing', async () => {
        const res = await request(app)
          .post('/api/habits')
          .set('Authorization', `Bearer ${userToken}`)
          .send({ type: 'water' });
        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Type, amount, and unit are required fields');
      });

      it('should successfully create habit log and update streak', async () => {
        const mockLog = {
          _id: 'mock_log_id',
          userId: 'mock_user_id',
          type: 'water',
          amount: 5,
          unit: 'glasses',
          date: new Date()
        };

        HabitLog.prototype.save = vi.fn().mockResolvedValue(mockLog);
        Streak.findOne = vi.fn().mockResolvedValue({
          userId: 'mock_user_id',
          currentStreak: 2,
          bestStreak: 5,
          lastLogDate: new Date(),
          save: vi.fn().mockResolvedValue({})
        });

        const res = await request(app)
          .post('/api/habits')
          .set('Authorization', `Bearer ${userToken}`)
          .send({
            type: 'water',
            amount: 5,
            unit: 'glasses'
          });

        expect(res.status).toBe(201);
        expect(res.body.type).toBe('water');
        expect(res.body.amount).toBe(5);
      });
    });

    describe('GET /api/habits - Fetch Habit Logs', () => {
      it('should retrieve logs for authenticated user', async () => {
        const mockLogs = [
          { _id: '1', type: 'water', amount: 4, unit: 'glasses' },
          { _id: '2', type: 'sleep', amount: 8, unit: 'hours' }
        ];
        HabitLog.find = vi.fn().mockReturnValue({
          sort: vi.fn().mockResolvedValue(mockLogs)
        } as any);

        const res = await request(app)
          .get('/api/habits')
          .set('Authorization', `Bearer ${userToken}`);

        expect(res.status).toBe(200);
        expect(res.body.length).toBe(2);
        expect(res.body[0].type).toBe('water');
      });
    });

    describe('GET /api/habits/stats - Fetch Statistics', () => {
      it('should return aggregated stats and streak status', async () => {
        const mockLogsToday = [
          { type: 'water', amount: 3 },
          { type: 'sleep', amount: 7 }
        ];
        HabitLog.find = vi.fn().mockResolvedValue(mockLogsToday);
        Streak.findOne = vi.fn().mockResolvedValue({
          currentStreak: 3,
          bestStreak: 10,
          lastLogDate: new Date()
        });

        const res = await request(app)
          .get('/api/habits/stats')
          .set('Authorization', `Bearer ${userToken}`);

        expect(res.status).toBe(200);
        expect(res.body.waterToday).toBe(3);
        expect(res.body.sleepToday).toBe(7);
        expect(res.body.streak.currentStreak).toBe(3);
      });
    });
  });

  describe('Challenges Controller API', () => {
    describe('POST /api/challenges - Admin Create Challenge', () => {
      it('should forbid non-admin users from creating challenges', async () => {
        const res = await request(app)
          .post('/api/challenges')
          .set('Authorization', `Bearer ${userToken}`)
          .send({ title: 'Drink more water' });
        expect(res.status).toBe(403);
        expect(res.body.error).toBe('Forbidden: Admin access only');
      });

      it('should allow admin to create challenge', async () => {
        const mockChallenge = {
          _id: 'mock_challenge_id',
          title: 'Walk 10k steps',
          duration: 7,
          isActive: true
        };
        Challenge.prototype.save = vi.fn().mockResolvedValue(mockChallenge);

        const res = await request(app)
          .post('/api/challenges')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ title: 'Walk 10k steps', duration: 7 });

        expect(res.status).toBe(201);
        expect(res.body.title).toBe('Walk 10k steps');
      });
    });

    describe('GET /api/challenges - Fetch Challenges', () => {
      it('should allow regular users to fetch challenges', async () => {
        const mockChallenges = [
          { title: 'Hydration Challenge', duration: 7 }
        ];
        Challenge.find = vi.fn().mockReturnValue({
          sort: vi.fn().mockResolvedValue(mockChallenges)
        } as any);

        const res = await request(app)
          .get('/api/challenges')
          .set('Authorization', `Bearer ${userToken}`);

        expect(res.status).toBe(200);
        expect(res.body[0].title).toBe('Hydration Challenge');
      });
    });
  });

  describe('Notifications Controller API', () => {
    describe('POST /api/notifications/subscribe - Push Subscription', () => {
      it('should subscribe device and return status code', async () => {
        const mockSubPayload = {
          subscription: {
            endpoint: 'https://updates.push.com/send/12345',
            keys: {
              p256dh: 'mock_p256dh',
              auth: 'mock_auth'
            }
          }
        };

        PushSubscription.findOne = vi.fn().mockResolvedValue(null);
        PushSubscription.prototype.save = vi.fn().mockResolvedValue({});

        const res = await request(app)
          .post('/api/notifications/subscribe')
          .set('Authorization', `Bearer ${userToken}`)
          .send(mockSubPayload);

        expect(res.status).toBe(201);
        expect(res.body.message).toBe('Subscribed to push notifications successfully');
      });
    });

    describe('POST /api/notifications/broadcast - Broadcast Push Notifications', () => {
      it('should allow admin to broadcast push messages', async () => {
        PushSubscription.find = vi.fn().mockResolvedValue([]);
        Notification.prototype.save = vi.fn().mockResolvedValue({});

        const res = await request(app)
          .post('/api/notifications/broadcast')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ message: 'Hello HydroTrack users!' });

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Notification broadcast complete');
      });
    });

    describe('GET /api/notifications - Fetch Notifications', () => {
      it('should fetch list of sent notifications for users', async () => {
        const mockNotifs = [
          { message: 'Weekly log reminder!', sentAt: new Date() }
        ];
        Notification.find = vi.fn().mockReturnValue({
          sort: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue(mockNotifs)
          })
        } as any);

        const res = await request(app)
          .get('/api/notifications')
          .set('Authorization', `Bearer ${userToken}`);

        expect(res.status).toBe(200);
        expect(res.body.length).toBe(1);
        expect(res.body[0].message).toBe('Weekly log reminder!');
      });
    });
  });
});
