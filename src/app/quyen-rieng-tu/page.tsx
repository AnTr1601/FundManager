import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Chính sách quyền riêng tư · Quỹ Minh Bạch",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 space-y-5 px-5 py-12">
      <h1 className="text-2xl font-bold tracking-tight">
        Chính sách quyền riêng tư
      </h1>
      <p className="text-sm text-muted-foreground">
        Cập nhật: 2026. Ứng dụng giúp quản lý quỹ chung minh bạch cho lớp/CLB.
      </p>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Dữ liệu thu thập</h2>
        <p className="text-foreground/80">
          Với thủ quỹ: email đăng nhập (qua Google) để xác định chủ quỹ. Với mỗi
          quỹ: tên quỹ, tên thành viên, các khoản thu/chi và ảnh chứng từ do thủ
          quỹ nhập. Ứng dụng <strong>không giữ hay chuyển tiền</strong>; tiền
          chuyển thẳng vào tài khoản ngân hàng của thủ quỹ.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Cách sử dụng &amp; chia sẻ</h2>
        <p className="text-foreground/80">
          Dữ liệu chỉ dùng để hiển thị tình hình quỹ cho thủ quỹ và người có link
          xem. <strong>Link công khai đã ẩn tên thành viên và ảnh chứng từ.</strong>{" "}
          Chúng tôi không bán dữ liệu cho bên thứ ba. Ảnh chứng từ lưu ở kho riêng
          tư, chỉ truy cập qua liên kết tạm thời (hết hạn ≤ 1 giờ).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Quyền của bạn</h2>
        <p className="text-foreground/80">
          Thủ quỹ có thể thu hồi link chia sẻ bất cứ lúc nào. Giao dịch không bị
          xóa (để minh bạch) nhưng có thể được đánh dấu &quot;đã hủy&quot; kèm lý
          do, luôn ghi nhận trong nhật ký.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Liên hệ</h2>
        <p className="text-foreground/80">
          Mọi thắc mắc về dữ liệu, vui lòng liên hệ thủ quỹ của quỹ liên quan.
        </p>
      </section>
    </main>
  );
}
