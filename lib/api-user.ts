import { apiError } from "./api";

const USER_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeUserId(raw: string | null | undefined): string | null {
  const id = raw?.trim();
  if (!id || !USER_ID_PATTERN.test(id)) return null;
  return id;
}

export function requireUserId(
  request: Request,
  body?: { user_id?: string | null } | null,
): string {
  const fromHeader = normalizeUserId(request.headers.get("x-user-id"));
  if (fromHeader) return fromHeader;

  const fromBody = normalizeUserId(body?.user_id ?? null);
  if (fromBody) return fromBody;

  const fromQuery = normalizeUserId(
    new URL(request.url).searchParams.get("user_id"),
  );
  if (fromQuery) return fromQuery;

  throw new Error("缺少用户身份，请刷新页面");
}

export function userIdApiError(message: string) {
  return apiError(message, 401);
}
