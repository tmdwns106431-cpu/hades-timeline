"use client";

import { useStore } from "@/lib/store";
import { useModal } from "@/lib/use-modal";

export function LoginModal() {
  const { loginOpen, setLoginOpen, loginEmail, setLoginEmail, loginPassword, setLoginPassword, loginError, handleLogin } = useStore();
  useModal(loginOpen, () => setLoginOpen(false));
  if (!loginOpen) return null;
  return (
    <div className="overlay" role="presentation" onClick={() => setLoginOpen(false)}>
      <form className="modal gp" role="dialog" aria-modal="true" aria-label="관리자 로그인" onClick={(e) => e.stopPropagation()} onSubmit={handleLogin}>
        <h2>관리자 로그인</h2>
        <label className="field">이메일
          <input type="email" autoComplete="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} required autoFocus />
        </label>
        <label className="field">비밀번호
          <input type="password" autoComplete="current-password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} required />
        </label>
        {loginError && <p className="alert" role="alert">{loginError}</p>}
        <div className="modal-actions">
          <button type="button" className="btn" onClick={() => setLoginOpen(false)}>닫기</button>
          <button type="submit" className="btn btn-p">로그인</button>
        </div>
      </form>
    </div>
  );
}
