import { useAuth } from '../lib/auth/AuthProvider'

export function SignOutButton() {
  const { signOut } = useAuth()

  return (
    <button
      type="button"
      onClick={() => void signOut()}
      className="icon-btn icon-btn--sign-out"
      aria-label="Sign out"
      title="Sign out"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M16 17l5-5-5-5M21 12H9"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )
}