import type { AuthUser } from "@/ports";
import type { UserId } from "@/domain/types";
import { DomainError } from "@/domain/errors";
import { hashPassword, verifyPassword } from "./password";

interface LocalUserRecord {
  id: UserId;
  email: string;
  passwordHash: string;
}

// Giữ singleton qua global để sống sót khi Next.js hot-reload ở chế độ dev
// (cùng lý do với container.ts — nếu không, tài khoản vừa đăng ký sẽ biến mất
// mỗi lần biên dịch lại).
const globalRef = globalThis as typeof globalThis & {
  __fmLocalUsers?: Map<string, LocalUserRecord>;
};

function store(): Map<string, LocalUserRecord> {
  if (!globalRef.__fmLocalUsers) globalRef.__fmLocalUsers = new Map();
  return globalRef.__fmLocalUsers;
}

function toAuthUser(record: LocalUserRecord): AuthUser {
  return { id: record.id, email: record.email };
}

/**
 * Đăng ký tài khoản email/mật khẩu mới (chỉ dùng cho backend in-memory —
 * backend Supabase dùng Supabase Auth thật, không qua registry này).
 */
export function registerLocalUser(email: string, password: string): AuthUser {
  const key = email.trim().toLowerCase();
  if (store().has(key)) {
    throw new DomainError("CONFLICT", "Email đã được đăng ký.");
  }
  const record: LocalUserRecord = {
    id: globalThis.crypto.randomUUID() as UserId,
    email: key,
    passwordHash: hashPassword(password),
  };
  store().set(key, record);
  return toAuthUser(record);
}

/** Kiểm tra email/mật khẩu; trả null nếu sai (không phân biệt email hay mật khẩu sai). */
export function verifyLocalCredentials(
  email: string,
  password: string,
): AuthUser | null {
  const record = store().get(email.trim().toLowerCase());
  if (!record) return null;
  return verifyPassword(password, record.passwordHash)
    ? toAuthUser(record)
    : null;
}

/** Tìm user đã đăng ký theo id (dùng khi đọc lại phiên từ cookie). */
export function findLocalUserById(id: string | undefined | null): AuthUser | null {
  if (!id) return null;
  for (const record of store().values()) {
    if (record.id === id) return toAuthUser(record);
  }
  return null;
}
