import { NavLink } from 'react-router-dom'
import { useAuth } from '../lib/auth/AuthProvider'
import { isAppAdmin } from '../lib/auth/roles'

export function MainNav() {
  const { user } = useAuth()
  const appAdmin = isAppAdmin(user)

  const links = [
    { to: '/', label: 'Home', end: true },
    { to: '/songs', label: 'Songs', end: false },
    { to: '/setlists', label: 'Setlists', end: false },
    { to: '/pads', label: 'Pads', end: false },
    { to: '/metronome', label: 'Metronome', end: false },
    ...(appAdmin
      ? [
          { to: '/admin/users', label: 'Users', end: false as const },
          { to: '/admin/churches', label: 'Churches', end: false as const },
          { to: '/admin/usage', label: 'Usage', end: false as const },
        ]
      : []),
    {
      to: user ? '/account' : '/login',
      label: user ? 'Profile' : 'Sign in',
      end: false,
    },
  ]

  return (
    <nav className="main-nav" aria-label="Main">
      {links.map((link) => (
        <NavLink
          key={link.label}
          to={link.to}
          end={link.end}
          className={({ isActive }) =>
            `main-nav__link ${isActive ? 'main-nav__link--active' : ''}`
          }
        >
          {link.label}
        </NavLink>
      ))}
    </nav>
  )
}