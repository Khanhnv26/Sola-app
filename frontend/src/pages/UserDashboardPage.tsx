import { Link } from 'react-router'

export function UserDashboardPage() {
  return (
    <section className="bento-card rounded-[24px] p-6 sm:p-8 max-w-xl space-y-4">
      <span
        className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
        style={{ background: 'var(--gold-soft-bg)', color: 'var(--gold-text)' }}
      >
        Sẽ mở ở Chặng 3
      </span>
      <h2 className="text-xl font-semibold" style={{ color: 'var(--ink-primary)' }}>
        Góc cá nhân &amp; Kênh riêng
      </h2>
      <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
        Màn hình thống kê 7 ngày, tạo kênh riêng và lưu nguồn Radio/Podcast cá nhân sẽ mở ở Chặng 3 sau khi có tính năng Đăng nhập.
      </p>
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Link to="/studio" className="charcoal-pill tactile focus-ring rounded-full px-5 py-2 text-xs font-semibold">
          Quay lại Phòng nghe
        </Link>
        <Link
          to="/discover"
          className="sub-tile tactile focus-ring rounded-full px-5 py-2 text-xs font-semibold"
          style={{ color: 'var(--ink-primary)' }}
        >
          Khám phá kênh
        </Link>
      </div>
    </section>
  )
}
