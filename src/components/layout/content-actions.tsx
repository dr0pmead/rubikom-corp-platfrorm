"use client";

import { Icon } from '@gravity-ui/uikit';
import { Button } from "@/components/rplus-ui/Button";
import { Plus, ArrowsRotateLeft, Funnel } from '@gravity-ui/icons';

export function ContentActions() {
    return (
        <div className="flex items-center justify-between h-full">
            <div className="flex items-center gap-2">
                <Button view="action" size="m">
                    <Icon data={Plus} size={16} />
                    New Item
                </Button>
                <Button view="outlined" size="m">
                    <Icon data={ArrowsRotateLeft} size={16} />
                </Button>
                <Button view="outlined" size="m">
                    <Icon data={Funnel} size={16} />
                    Filter
                </Button>
            </div>
        </div>
    );
}
