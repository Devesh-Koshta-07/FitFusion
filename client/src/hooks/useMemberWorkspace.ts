import { useEffect, useState } from 'react';
import {
  getDefaultWorkspaceState,
  loadMemberWorkspace,
  saveMemberWorkspace,
  type MemberWorkspaceState,
} from '@/lib/memberWorkspace';

export function useMemberWorkspace(userId?: string) {
  const [workspace, setWorkspace] = useState<MemberWorkspaceState>(getDefaultWorkspaceState());
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!userId) {
      setWorkspace(getDefaultWorkspaceState());
      setLoaded(false);
      return;
    }

    setWorkspace(loadMemberWorkspace(userId));
    setLoaded(true);
  }, [userId]);

  useEffect(() => {
    if (!userId || !loaded) {
      return;
    }

    saveMemberWorkspace(userId, workspace);
  }, [loaded, userId, workspace]);

  return { workspace, setWorkspace, loaded };
}
