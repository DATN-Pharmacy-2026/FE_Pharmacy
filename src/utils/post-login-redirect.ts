import type { AuthUser } from '@services/auth/auth.types';
import { resolveDefaultAppRoute } from './access-control';

export const resolvePostLoginRoute = (user: AuthUser): string => resolveDefaultAppRoute(user);
