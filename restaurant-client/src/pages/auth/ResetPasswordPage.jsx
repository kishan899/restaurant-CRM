import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { resetPassword } from '../../api/auth.api'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import toast from 'react-hot-toast'

export default function ResetPasswordPage() {
  const { token } = useParams()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    if (password.length < 6) return toast.error('Password must be at least 6 characters.')
    if (password !== confirmPassword) return toast.error('Passwords do not match.')
    setLoading(true)
    try {
      const response = await resetPassword({ token, password })
      toast.success(response.data.message)
      navigate('/login', { replace: true })
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not reset password. Request a new link and try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6" style={{ backgroundColor: 'var(--color-bg)' }}>
      <section className="w-full max-w-md rounded-2xl p-8" style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border-2)', boxShadow: 'var(--shadow-md)' }}>
        <Link to="/login" className="flex items-center gap-2 mb-8 w-fit">
          <img src="/DineDesk.png" alt="DineDesk" className="w-8 h-8 rounded-lg object-cover" />
          <span className="font-bold text-sm" style={{ color: 'var(--color-text)' }}>DineDesk</span>
        </Link>
        <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--color-text)' }}>Choose a new password</h1>
        <p className="text-sm mb-6" style={{ color: 'var(--color-muted)' }}>Your reset link is valid for 30 minutes.</p>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Input label="New password" type="password" autoComplete="new-password" required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} />
          <Input label="Confirm new password" type="password" autoComplete="new-password" required minLength={6} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
          <Button type="submit" loading={loading} className="w-full" size="lg">Update password</Button>
        </form>
      </section>
    </main>
  )
}
