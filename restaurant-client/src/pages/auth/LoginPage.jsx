import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { loginOwner } from '../../api/auth.api'
import { useAuth } from '../../context/AuthContext'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import toast from 'react-hot-toast'
import { useState } from 'react'

export default function LoginPage() {
  const { register, handleSubmit, formState: { errors } } = useForm()
  const { login } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      const res = await loginOwner(data)
      login(res.data.token, res.data.data.user)
      toast.success(`Welcome back, ${res.data.data.user.name}!`)
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed. Check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--color-bg)' }}>
      {/* Left brand panel */}
      <div
        className="hidden lg:flex flex-col justify-between w-96 p-10 shrink-0"
        style={{ backgroundColor: 'var(--color-primary)' }}
      >
        <div className="flex items-center gap-2.5">
          <img src="/DineDesk.png" alt="DineDesk" className="w-8 h-8 rounded-lg object-cover" />
          <span className="text-white font-bold text-sm">DineDesk</span>
        </div>
        <div>
          <h2 className="text-white text-3xl font-bold leading-snug">
            Manage your restaurant smarter
          </h2>
          <p className="text-orange-100 text-sm mt-3 leading-relaxed">
            One dashboard for your menu, categories, and restaurant profile. Get listed and approved in minutes.
          </p>
          <div className="flex flex-col gap-2.5 mt-8">
            {['Unlimited menu categories', 'Sub-category nesting', 'Image uploads with Cloudinary', 'Admin approval workflow'].map(f => (
              <div key={f} className="flex items-center gap-2 text-sm text-orange-100">
                <div className="w-1.5 h-1.5 rounded-full bg-white/60 shrink-0" />
                {f}
              </div>
            ))}
          </div>
        </div>
        <p className="text-orange-200 text-xs">© 2026 RestaurantCRM</p>
      </div>

      {/* Right login form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <img src="/DineDesk.png" alt="DineDesk" className="w-8 h-8 rounded-lg object-cover" />
            <span className="font-bold text-sm" style={{ color: 'var(--color-text)' }}>DineDesk</span>
          </div>

          <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--color-text)' }}>Sign in</h1>
          <p className="text-sm mb-7" style={{ color: 'var(--color-muted)' }}>Enter your credentials to access your dashboard</p>

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <Input
              label="Email address"
              type="email"
              placeholder="you@example.com"
              error={errors.email?.message}
              {...register('email', {
                required: 'Email is required',
                pattern: { value: /^\S+@\S+\.\S+$/, message: 'Invalid email' },
              })}
            />
            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              error={errors.password?.message}
              {...register('password', { required: 'Password is required' })}
            />
            <div className="-mt-2 text-right">
              <Link to="/forgot-password" className="text-sm font-semibold" style={{ color: 'var(--color-primary)' }}>
                Forgot password?
              </Link>
            </div>
            <Button type="submit" loading={loading} className="w-full mt-1" size="lg">
              Sign In
            </Button>
          </form>

          <p className="text-center text-sm mt-6" style={{ color: 'var(--color-muted)' }}>
            New restaurant?{' '}
            <Link to="/register" className="font-semibold transition-colors" style={{ color: 'var(--color-primary)' }}>
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
