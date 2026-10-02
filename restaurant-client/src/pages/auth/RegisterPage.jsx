import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { registerOwner } from '../../api/auth.api'
import { useAuth } from '../../context/AuthContext'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import { ChefHat } from 'lucide-react'
import toast from 'react-hot-toast'
import { useState } from 'react'

export default function RegisterPage() {
  const { register, handleSubmit, formState: { errors } } = useForm()
  const { login } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      const res = await registerOwner({
        name: data.name,
        email: data.email,
        password: data.password,
        restaurantName: data.restaurantName,
      })
      login(res.data.token, res.data.data.user)
      toast.success('Account created! Complete your restaurant profile.')
      navigate('/dashboard/restaurant')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed')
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
          <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
            <ChefHat size={18} color="white" />
          </div>
          <span className="text-white font-bold text-sm">RestaurantCRM</span>
        </div>
        <div>
          <h2 className="text-white text-3xl font-bold leading-snug">
            List your restaurant today
          </h2>
          <p className="text-orange-100 text-sm mt-3 leading-relaxed">
            Join hundreds of restaurants already managing their menus on our platform.
          </p>
          <div className="mt-8 p-4 bg-white/10 rounded-xl border border-white/20">
            <p className="text-white text-xs font-semibold mb-1">How it works</p>
            <div className="flex flex-col gap-2 mt-2">
              {['Create your owner account', 'Complete your restaurant profile', 'Wait for admin approval', 'Go live!'].map((s, i) => (
                <div key={s} className="flex items-center gap-2.5 text-xs text-orange-100">
                  <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-white text-xs font-bold shrink-0">{i + 1}</span>
                  {s}
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className="text-orange-200 text-xs">© 2026 RestaurantCRM</p>
      </div>

      {/* Right form */}
      <div className="flex-1 flex items-center justify-center p-8 overflow-y-auto">
        <div className="w-full max-w-sm py-8">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'var(--color-primary)' }}>
              <ChefHat size={16} color="white" />
            </div>
            <span className="font-bold text-sm" style={{ color: 'var(--color-text)' }}>RestaurantCRM</span>
          </div>

          <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--color-text)' }}>Create account</h1>
          <p className="text-sm mb-7" style={{ color: 'var(--color-muted)' }}>Fill in your details to get started</p>

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            {/* Owner section */}
            <div
              className="rounded-xl border p-4 flex flex-col gap-3"
              style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-surface)' }}
            >
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--color-primary)' }}>
                Owner Details
              </p>
              <Input
                label="Full name"
                placeholder="John Doe"
                error={errors.name?.message}
                {...register('name', { required: 'Name is required' })}
              />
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
                placeholder="Min 6 characters"
                error={errors.password?.message}
                {...register('password', {
                  required: 'Password is required',
                  minLength: { value: 6, message: 'Min 6 characters' },
                })}
              />
            </div>

            {/* Restaurant section */}
            <div
              className="rounded-xl border p-4 flex flex-col gap-3"
              style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-surface)' }}
            >
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--color-primary)' }}>
                Restaurant Details
              </p>
              <Input
                label="Restaurant name"
                placeholder="e.g. The Spice Garden"
                error={errors.restaurantName?.message}
                {...register('restaurantName', { required: 'Restaurant name is required' })}
              />
            </div>

            <Button type="submit" loading={loading} className="w-full" size="lg">
              Create Account
            </Button>
          </form>

          <p className="text-center text-sm mt-5" style={{ color: 'var(--color-muted)' }}>
            Already have an account?{' '}
            <Link to="/login" className="font-semibold" style={{ color: 'var(--color-primary)' }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
