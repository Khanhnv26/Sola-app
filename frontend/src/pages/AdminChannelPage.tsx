import { Link } from 'react-router'

export function AdminChannelPage() {
  return (
    <section className="bento-card rounded-[24px] p-6 sm:p-8 max-w-xl space-y-4">
      <span
        className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
        style={{ background: 'var(--gold-soft-bg)', color: 'var(--gold-text)' }}
      >
        Sẽ mở ở Chặng 4
      </span>
      <h2 className="text-xl font-semibold" style={{ color: 'var(--ink-primary)' }}>
        Quản lý kênh &amp; Tín hiệu phát
      </h2>
      <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
        Màn hình theo dõi tình trạng nguồn phát và duyệt kênh cộng đồng dành cho Quản trị viên sẽ được mở ở Chặng 4.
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
