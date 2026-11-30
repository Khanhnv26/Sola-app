import { Link } from 'react-router'

export function LoginPage() {
  return (
    <div className="flex-1 flex items-center justify-center">
      <section className="bento-card rounded-[24px] p-6 sm:p-8 max-w-lg w-full space-y-4">
        <span
          className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
          style={{ background: 'var(--gold-soft-bg)', color: 'var(--gold-text)' }}
        >
          Sẽ mở ở Chặng 2
        </span>
        <h1 className="text-2xl font-semibold" style={{ color: 'var(--ink-primary)' }}>
          Đăng nhập &amp; Đồng bộ tài khoản
        </h1>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
          Tính năng xác thực tài khoản và tự động gộp dữ liệu nghe thử sẽ được mở khi hoàn thành Backend Chặng 2.
          Hiện tại bạn có thể nghe thử toàn bộ kênh công khai và Podcast ở Phòng nghe mà không cần tài khoản.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            to="/studio"
            className="charcoal-pill tactile focus-ring rounded-full px-5 py-2.5 text-xs font-semibold"
          >
            Vào Phòng nghe ngay
          </Link>
          <Link
            to="/discover"
            className="sub-tile tactile focus-ring rounded-full px-5 py-2.5 text-xs font-semibold"
            style={{ color: 'var(--ink-primary)' }}
          >
            Khám phá kênh
          </Link>
        </div>
      </section>
    </div>
  )
}
