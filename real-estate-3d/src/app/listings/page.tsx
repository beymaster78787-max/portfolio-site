import React, { Suspense } from "react";
import { listProperties } from "@/lib/data-service";
import { ListingsDirectoryClient } from "@/components/pages/ListingsDirectoryClient";

export const dynamic = "force-dynamic";

export default async function ListingsPage() {
  const properties = await listProperties();

  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-16 text-sm text-slate-500">
          Loading 3D Directory...
        </div>
      }
    >
      <ListingsDirectoryClient properties={properties} />
    </Suspense>
  );
}
