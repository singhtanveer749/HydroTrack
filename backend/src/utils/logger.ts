import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Helper for ESM directory paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const logDirectory = path.join(__dirname, '..', '..', 'logs');

if (!fs.existsSync(logDirectory)) {
  fs.mkdirSync(logDirectory, { recursive: true });
}

const logFilePath = path.join(logDirectory, 'server.log');

export class Logger {
  private static formatMessage(level: string, message: string): string {
    const timestamp = new Date().toISOString();
    return `[${timestamp}] [${level.toUpperCase()}] ${message}`;
  }

  private static appendToFile(message: string) {
    fs.appendFile(logFilePath, message + '\n', (err) => {
      if (err) {
        console.error('Failed to write to log file:', err);
      }
    });
  }

  public static info(message: string) {
    const formatted = this.formatMessage('INFO', message);
    console.log(`\x1b[32m${formatted}\x1b[0m`); // Green color
    this.appendToFile(formatted);
  }

  public static warn(message: string) {
    const formatted = this.formatMessage('WARN', message);
    console.warn(`\x1b[33m${formatted}\x1b[0m`); // Yellow color
    this.appendToFile(formatted);
  }

  public static error(message: string, error?: any) {
    const errorDetails = error ? ` - Details: ${error.stack || error.message || error}` : '';
    const formatted = this.formatMessage('ERROR', `${message}${errorDetails}`);
    console.error(`\x1b[31m${formatted}\x1b[0m`); // Red color
    this.appendToFile(formatted);
  }

  public static debug(message: string) {
    if (process.env.NODE_ENV !== 'production') {
      const formatted = this.formatMessage('DEBUG', message);
      console.log(`\x1b[36m${formatted}\x1b[0m`); // Cyan color
      this.appendToFile(formatted);
    }
  }
}
