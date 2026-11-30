export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly rawMessage: string

  constructor(status: number, code: string, rawMessage: string) {
    super(rawMessage)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.rawMessage = rawMessage
  }
}

export function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError'
}

const ERROR_CODE_MESSAGES: Record<string, string> = {
  STATION_NOT_FOUND: 'Không tìm thấy kênh nghe hoặc kênh đã tạm ẩn.',
  VALIDATION_ERROR: 'Từ khóa hoặc bộ lọc chưa hợp lệ. Bạn vui lòng kiểm tra lại.',
  NOT_FOUND: 'Không tìm thấy nội dung bạn đang tìm.',
  INTERNAL_ERROR: 'Hệ thống đang bận một chút, bạn vui lòng thử lại sau nhé.',
}

export function getFriendlyErrorMessage(err: unknown): string {
  if (isAbortError(err)) {
    return ''
  }
  if (err instanceof ApiError) {
    return ERROR_CODE_MESSAGES[err.code] ?? 'Chưa thể tải dữ liệu lúc này. Bạn vui lòng thử lại.'
  }
  return 'Chưa thể kết nối tới máy chủ Sola. Bạn hãy kiểm tra lại kết nối nhé.'
}
