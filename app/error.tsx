"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="gp empty" style={{ maxWidth: 520, margin: "60px auto" }}>
      <p>화면을 불러오는 중 문제가 생겼어요.</p>
      <button type="button" className="btn btn-p" onClick={reset}>다시 시도</button>
    </div>
  );
}
