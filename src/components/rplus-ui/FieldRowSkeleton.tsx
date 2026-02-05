import { Skeleton } from "@gravity-ui/uikit";

interface FieldRowSkeletonProps {
    /**
     * Width of the label skeleton (e.g., "w-24", "w-32")
     * Default: "w-28"
     */
    labelWidth?: string;
    /**
     * Whether this is a full-width field (no label/value split)
     * Default: false
     */
    fullWidth?: boolean;
}

/**
 * Skeleton loader for a single FieldRow.
 * Mimics the layout of FieldRow component with label and input.
 */
export function FieldRowSkeleton({ labelWidth = "w-28", fullWidth = false }: FieldRowSkeletonProps) {
    if (fullWidth) {
        return (
            <div className="flex flex-col gap-1.5 py-2">
                <Skeleton className="h-10 w-full rounded bg-muted/50" />
            </div>
        );
    }

    return (
        <div className="flex items-center gap-4 py-2">
            <div className={`flex-shrink-0 ${labelWidth}`}>
                <Skeleton className="h-4 w-full rounded bg-muted/50" />
            </div>
            <div className="flex-1">
                <Skeleton className="h-10 w-full rounded bg-muted/50" />
            </div>
        </div>
    );
}

interface TabContentSkeletonProps {
    /**
     * Number of field rows to render
     * Default: 5
     */
    fieldCount?: number;
    /**
     * Whether to show a section separator
     * Default: false
     */
    withSeparator?: boolean;
    /**
     * Number of fields after separator (if withSeparator is true)
     * Default: 2
     */
    secondSectionFieldCount?: number;
}

/**
 * Skeleton loader for tab content with multiple fields.
 * Use this for loading states in tabs with form fields.
 */
export function TabContentSkeleton({
    fieldCount = 5,
    withSeparator = false,
    secondSectionFieldCount = 2
}: TabContentSkeletonProps) {
    return (
        <div className="space-y-1">
            {Array.from({ length: fieldCount }).map((_, i) => (
                <FieldRowSkeleton key={`field-${i}`} />
            ))}

            {withSeparator && (
                <>
                    <div className="mt-8 pt-8 border-t border-border/40">
                        <Skeleton className="h-3 w-32 rounded bg-muted/50 mb-4" />
                    </div>
                    <div className="space-y-1">
                        {Array.from({ length: secondSectionFieldCount }).map((_, i) => (
                            <FieldRowSkeleton key={`field-section2-${i}`} />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
