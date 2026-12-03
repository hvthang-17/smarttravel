import { t } from './language';

export function apiErrorMessage(error: unknown, fallback: string): string {
  return t(error instanceof Error && error.message.trim() ? error.message : fallback);
}
