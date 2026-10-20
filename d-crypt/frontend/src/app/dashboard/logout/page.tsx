import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";

export default function LogoutPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="max-w-md border-border bg-card p-8 text-center shadow-lg">
        <CardContent className="space-y-4 pt-0">
          <h1 className="font-display text-2xl font-light tracking-tight text-foreground sm:text-3xl">
            Logged out
          </h1>
          <p className="text-sm text-muted-foreground">
            You have been logged out of your session.
          </p>
          <div className="pt-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-[#F4F2EC] transition-colors hover:bg-accent/90"
            >
              Back to Dashboard
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
