import { UserRole } from '../types';

export function getDashboardPathForRole(role: UserRole): string {
  switch (role) {
    case 'CUSTOMER':
      return '/customer';
    case 'RESTAURANT':
      return '/restaurant';
    case 'NGO':
      return '/ngo';
    case 'ADMIN':
      return '/admin';
  }
}
