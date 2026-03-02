import { LoginForm } from "@/components/auth/login-form"

export default function LoginPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-balance">Welcome back, Rider</h1>
        <p className="text-muted-foreground">
          Sign in to RideIndia and continue your riding journey
        </p>
      </div>

      <LoginForm />
    </div>
  )
}
