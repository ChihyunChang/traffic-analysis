/**
 * Display utility functions for formatting dates, times, and user information
 * Based on patterns from Winedge UI but adapted for traffic-train-analytics
 */

import { type MantineColor } from '@mantine/core';

/**
 * Format a date to a localized string with full date and time
 * @param date - Date string, Date object, or timestamp
 * @param locale - Locale string (default: 'en-US')
 * @param options - Intl.DateTimeFormatOptions for customization
 * @returns Formatted date string
 */
export function formatDateTime(
  date: Date | string | number | null | undefined,
  locale = 'en-US',
  options?: Intl.DateTimeFormatOptions
): string {
  if (!date) return '—';
  
  const dateObj = new Date(date);
  if (isNaN(dateObj.getTime())) return '—';
  
  const defaultOptions: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    month: 'short',
    year: 'numeric',
    ...options
  };
  
  return new Intl.DateTimeFormat(locale, defaultOptions).format(dateObj);
}

/**
 * Format a date to a simple localized string (date only)
 * @param date - Date string, Date object, or timestamp
 * @param locale - Locale string (default: 'en-US')
 * @returns Formatted date string without time
 */
export function formatDate(
  date: Date | string | number | null | undefined,
  locale = 'en-US'
): string {
  if (!date) return '—';
  
  const dateObj = new Date(date);
  if (isNaN(dateObj.getTime())) return '—';
  
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(dateObj);
}

/**
 * Format a date as relative time from now (e.g., "2 hours ago", "in 3 days")
 * @param date - Date string, Date object, or timestamp
 * @param locale - Locale string (default: 'en-US')
 * @returns Relative time string
 */
export function formatRelativeTime(
  date: Date | string | number | null | undefined,
  locale = 'en-US'
): string {
  if (!date) return '—';
  
  const dateObj = new Date(date);
  if (isNaN(dateObj.getTime())) return '—';
  
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - dateObj.getTime()) / 1000);
  const absDiff = Math.abs(diffInSeconds);
  
  // Use Intl.RelativeTimeFormat if available
  if (typeof Intl !== 'undefined' && Intl.RelativeTimeFormat) {
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
    
    if (absDiff < 60) {
      return rtf.format(-diffInSeconds, 'second');
    } else if (absDiff < 3600) {
      return rtf.format(-Math.floor(diffInSeconds / 60), 'minute');
    } else if (absDiff < 86400) {
      return rtf.format(-Math.floor(diffInSeconds / 3600), 'hour');
    } else if (absDiff < 2592000) {
      return rtf.format(-Math.floor(diffInSeconds / 86400), 'day');
    } else if (absDiff < 31536000) {
      return rtf.format(-Math.floor(diffInSeconds / 2592000), 'month');
    } else {
      return rtf.format(-Math.floor(diffInSeconds / 31536000), 'year');
    }
  }
  
  // Fallback for older browsers
  if (diffInSeconds > 0) {
    if (absDiff < 60) return `${absDiff} seconds ago`;
    if (absDiff < 3600) return `${Math.floor(absDiff / 60)} minutes ago`;
    if (absDiff < 86400) return `${Math.floor(absDiff / 3600)} hours ago`;
    if (absDiff < 2592000) return `${Math.floor(absDiff / 86400)} days ago`;
    if (absDiff < 31536000) return `${Math.floor(absDiff / 2592000)} months ago`;
    return `${Math.floor(absDiff / 31536000)} years ago`;
  } else {
    if (absDiff < 60) return `in ${absDiff} seconds`;
    if (absDiff < 3600) return `in ${Math.floor(absDiff / 60)} minutes`;
    if (absDiff < 86400) return `in ${Math.floor(absDiff / 3600)} hours`;
    if (absDiff < 2592000) return `in ${Math.floor(absDiff / 86400)} days`;
    if (absDiff < 31536000) return `in ${Math.floor(absDiff / 2592000)} months`;
    return `in ${Math.floor(absDiff / 31536000)} years`;
  }
}

/**
 * Get a formatted timestamp with both relative and absolute time
 * Useful for tooltips showing both formats
 * @param date - Date string, Date object, or timestamp
 * @param locale - Locale string (default: 'en-US')
 * @returns Object with relative and absolute formatted dates
 */
export function getTimestampDisplay(
  date: Date | string | number | null | undefined,
  locale = 'en-US'
): {
  relative: string;
  absolute: string;
  dateOnly: string;
} {
  return {
    absolute: formatDateTime(date, locale),
    dateOnly: formatDate(date, locale),
    relative: formatRelativeTime(date, locale),
  };
}

/**
 * Format user display name
 * @param user - User object with username, first_name, last_name, and email
 * @returns Formatted display name
 */
export function formatUserDisplayName(user: {
  username?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
} | null | undefined): string {
  if (!user) return '—';
  
  // If we have both first and last name, use full name
  if (user.first_name && user.last_name) {
    return `${user.first_name} ${user.last_name}`;
  }
  
  // If we have either first or last name, use that
  if (user.first_name) return user.first_name;
  if (user.last_name) return user.last_name;
  
  // Otherwise use username
  if (user.username) return user.username;
  
  // Last resort: use email
  if (user.email) return user.email;
  
  return '—';
}

/**
 * Get user initials for avatar display
 * @param user - User object with username, first_name, last_name, and email
 * @returns Two-letter initials
 */
export function getUserInitials(user: {
  username?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
} | null | undefined): string {
  if (!user) return '??';
  
  // If we have both first and last name, use their initials
  if (user.first_name && user.last_name) {
    return `${user.first_name[0]}${user.last_name[0]}`.toUpperCase();
  }
  
  // If we have a username with multiple words, use first letters
  if (user.username) {
    const parts = user.username.split(/[\s._-]+/);
    if (parts.length > 1) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    // Single word username: use first two letters
    return user.username.slice(0, 2).toUpperCase();
  }
  
  // Use email before @ symbol
  if (user.email) {
    const emailName = user.email.split('@')[0];
    return emailName.slice(0, 2).toUpperCase();
  }
  
  return '??';
}

/**
 * Avatar colors for consistent user avatar backgrounds
 * Based on Mantine's color palette
 */
export const AVATAR_COLORS: MantineColor[] = [
  'blue',
  'cyan',
  'grape',
  'green',
  'indigo',
  'lime',
  'orange',
  'pink',
  'red',
  'teal',
  'violet',
  'yellow',
];

/**
 * Get a consistent color for a user avatar based on their identifier
 * @param identifier - Username, email, or any string identifier
 * @returns Mantine color name
 */
export function getUserAvatarColor(identifier: string | null | undefined): MantineColor {
  if (!identifier) return AVATAR_COLORS[0];
  
  // Use simple hash of the string to get consistent color
  let hash = 0;
  for (let i = 0; i < identifier.length; i++) {
    hash = identifier.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

/**
 * Format file size in human-readable format
 * @param bytes - File size in bytes
 * @returns Formatted file size string
 */
export function formatFileSize(bytes: number | null | undefined): string {
  if (bytes == null || bytes === 0) return '0 B';
  
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${units[i]}`;
}

/**
 * Get display information for model status
 * @param status - Model status
 * @returns Object with color and label for the status
 */
export function getModelStatusDisplay(status: string | undefined): {
  color: MantineColor;
  label: string;
} {
  switch (status) {
    case 'active':
      return { color: 'green', label: 'Active' };
    case 'available':
      return { color: 'blue', label: 'Available' };
    case 'pending':
      return { color: 'yellow', label: 'Pending' };
    case 'processing':
      return { color: 'cyan', label: 'Processing' };
    case 'failed':
    case 'error':
      return { color: 'red', label: 'Error' };
    default:
      return { color: 'gray', label: 'Unknown' };
  }
}

/**
 * Format ISO timestamp for display in tables
 * Provides a consistent format across the application
 * @param timestamp - ISO timestamp string
 * @param showTime - Whether to include time (default: true)
 * @param locale - Locale string (default: 'en-US')
 * @returns Formatted timestamp
 */
export function formatTableTimestamp(
  timestamp: string | null | undefined,
  showTime = true,
  locale = 'en-US'
): string {
  if (!timestamp) return '—';
  
  return showTime 
    ? formatDateTime(timestamp, locale)
    : formatDate(timestamp, locale);
}