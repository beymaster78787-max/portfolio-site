import React from 'react';
import { isAdminAuthenticated } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { AdminWorkspace } from '@/components/admin/AdminWorkspace';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();
  const db = await getDb();

  return (
    <AdminWorkspace
      initialAuthenticated={authenticated}
      initialDb={authenticated ? db : null}
      wordmark={db.settings.wordmark}
    />
  );
}
