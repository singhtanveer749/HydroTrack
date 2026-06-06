import { Schema, model, Document } from 'mongoose';

// User Schema
export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: 'User' | 'Admin';
  createdAt: Date;
}

const UserSchema = new Schema<IUser>({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, index: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['User', 'Admin'], default: 'User' },
  createdAt: { type: Date, default: Date.now }
});

export const User = model<IUser>('User', UserSchema);

// HabitLog Schema
export interface IHabitLog extends Document {
  userId: Schema.Types.ObjectId;
  type: 'water' | 'sleep' | 'exercise';
  amount: number;
  unit: string;
  date: Date;
  notes?: string;
}

const HabitLogSchema = new Schema<IHabitLog>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['water', 'sleep', 'exercise'], required: true },
  amount: { type: Number, required: true },
  unit: { type: String, required: true },
  date: { type: Date, required: true, default: Date.now },
  notes: { type: String }
});

export const HabitLog = model<IHabitLog>('HabitLog', HabitLogSchema);

// Challenge Schema
export interface IChallenge extends Document {
  adminId: Schema.Types.ObjectId;
  title: string;
  duration: number; // in days
  createdAt: Date;
  isActive: boolean;
}

const ChallengeSchema = new Schema<IChallenge>({
  adminId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  duration: { type: Number, required: true, default: 7 },
  createdAt: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true }
});

export const Challenge = model<IChallenge>('Challenge', ChallengeSchema);

// Notification Schema
export interface INotification extends Document {
  adminId: Schema.Types.ObjectId;
  message: string;
  sentAt: Date;
  recipientCount: number;
}

const NotificationSchema = new Schema<INotification>({
  adminId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  message: { type: String, required: true },
  sentAt: { type: Date, default: Date.now },
  recipientCount: { type: Number, default: 0 }
});

export const Notification = model<INotification>('Notification', NotificationSchema);

// Streak Schema
export interface IStreak extends Document {
  userId: Schema.Types.ObjectId;
  currentStreak: number;
  bestStreak: number;
  lastLogDate: Date | null;
}

const StreakSchema = new Schema<IStreak>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  currentStreak: { type: Number, default: 0 },
  bestStreak: { type: Number, default: 0 },
  lastLogDate: { type: Date, default: null }
});

export const Streak = model<IStreak>('Streak', StreakSchema);

// PushSubscription Schema
export interface IPushSubscription extends Document {
  userId?: Schema.Types.ObjectId;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  subscribedAt: Date;
}

const PushSubscriptionSchema = new Schema<IPushSubscription>({
  userId: { type: Schema.Types.ObjectId, ref: 'User' },
  endpoint: { type: String, required: true, unique: true },
  keys: {
    p256dh: { type: String, required: true },
    auth: { type: String, required: true }
  },
  subscribedAt: { type: Date, default: Date.now }
});

export const PushSubscription = model<IPushSubscription>('PushSubscription', PushSubscriptionSchema);
