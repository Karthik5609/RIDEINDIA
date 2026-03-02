import { SignUpForm } from "@/components/auth/signup-form"

export default function SignUpPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-balance">Create your RideIndia account</h1>
        <p className="text-muted-foreground">
          Join India&apos;s rider community to share experiences, plan rides, and connect
        </p>
      </div>

      <SignUpForm />
    </div>
  )
}
