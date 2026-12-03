import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-7 px-5 py-16">
      <div className="space-y-4">
        <span
          aria-hidden
          className="grid h-12 w-12 place-items-center rounded-2xl bg-brand text-xl font-bold text-brand-foreground shadow-sm"
        >
          Q
        </span>
        <h1 className="text-4xl font-bold tracking-tight">Quỹ Minh Bạch</h1>
        <p className="text-lg text-muted-foreground">
          Quỹ chung ai cũng xem được, thủ quỹ nhập trong 10 giây.
        </p>
      </div>
      <p className="text-muted-foreground">
        Quản lý quỹ minh bạch cho lớp học, câu lạc bộ và nhóm nhỏ. Mọi khoản thu
        chi đều công khai, có ảnh chứng từ, và không sửa xóa lén được.
      </p>
      <div>
        <Link href="/funds" className="btn btn-primary">
          Vào khu thủ quỹ →
        </Link>
      </div>
    </main>
  );
}
