import { Card, CardContent } from "@/components/ui/card";

export default function SecureDatasetPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="max-w-md border-border bg-card p-8 text-center shadow-lg">
        <CardContent className="space-y-3 pt-0">
          <h1 className="font-display text-2xl font-light tracking-tight text-foreground sm:text-3xl">
            Secure Dataset
          </h1>
          <p className="text-sm text-muted-foreground">
            This section isn&apos;t built yet.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
