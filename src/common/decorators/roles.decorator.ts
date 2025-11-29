import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../interfaces';

export const ROLES_KEY = 'roles';

/**
 * Decorator to set required roles for a route
 * Usage: @Roles(UserRole.ADMIN, UserRole.MODERATOR)
 */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);