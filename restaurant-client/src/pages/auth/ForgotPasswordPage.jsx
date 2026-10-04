import { useState } from 'react'
import { Link } from 'react-router-dom'
import { forgotPassword } from '../../api/auth.api'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import toast from 'react-hot-toast'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setLoading(true)
    try {
      const response = await forgotPassword({ email })
      setSent(true)
      toast.success(response.data.message)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not send the reset email. Please try again.')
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
        <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--color-text)' }}>Forgot password?</h1>
        <p className="text-sm mb-6" style={{ color: 'var(--color-muted)' }}>Enter your owner account email and we’ll send a secure reset link.</p>
        {sent ? (
          <div className="rounded-xl p-4 text-sm leading-relaxed" style={{ backgroundColor: 'var(--color-bg)', color: 'var(--color-text-2)' }}>
            If that email belongs to an account, a reset link has been sent. Check your inbox and spam folder.
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-4">
            <Input label="Email address" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
            <Button type="submit" loading={loading} className="w-full" size="lg">Send reset link</Button>
          </form>
        )}
        <p className="text-center text-sm mt-6" style={{ color: 'var(--color-muted)' }}><Link to="/login" className="font-semibold" style={{ color: 'var(--color-primary)' }}>Back to sign in</Link></p>
      </section>
    </main>
  )
}
