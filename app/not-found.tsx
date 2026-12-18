import Link from "next/link";

export default function NotFound() {
  return (
    <div className="gp empty" style={{ maxWidth: 520, margin: "60px auto" }}>
      <p className="o" style={{ fontSize: 40, margin: 0 }}>404</p>
      <p>찾을 수 없는 페이지예요.</p>
      <Link href="/" className="btn btn-p">홈으로</Link>
    </div>
  );
}
