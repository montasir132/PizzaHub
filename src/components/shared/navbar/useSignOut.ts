"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function useSignOut() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  const signOut = useCallback(async () => {
    setPending(true);
    try {
      const { error } = await authClient.signOut();
      if (!error) {
        router.push("/");
        router.refresh();
      }
    } finally {
      setPending(false);
    }
  }, [router]);

  return { signOut, pending };
}
