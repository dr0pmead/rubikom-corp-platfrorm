import { Skeleton } from "@gravity-ui/uikit";

export function RegistryTableSkeleton() {
    return (
        <div className="flex flex-col">
            {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 px-4 py-3 border-b border-border/50 last:border-0">
                    <Skeleton className="h-5 w-1/4 rounded bg-muted/50" />
                    <Skeleton className="h-5 w-1/4 rounded bg-muted/50" />
                    <Skeleton className="h-5 w-1/4 rounded bg-muted/50" />
                    <Skeleton className="h-5 w-1/4 rounded bg-muted/50" />
                </div>
            ))}
        </div>
    );
}
