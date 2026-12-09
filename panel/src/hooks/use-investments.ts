import { useQuery } from "@tanstack/react-query";
import { useSpace } from "@/hooks/use-space";
import { api } from "@/lib/api";

/** The open space's ETF and share positions, oldest first, with their daily prices. */
export function useInvestments() {
  const space = useSpace();
  return useQuery({
    queryKey: ["investments", space.id],
    queryFn: () => api.investments(space.id),
  });
}

/** Today's course of the linked positions, asked only while the one-day view is open. */
export function useIntraday(enabled: boolean) {
  const space = useSpace();
  return useQuery({
    queryKey: ["intraday", space.id],
    queryFn: () => api.intraday(space.id),
    enabled,
    staleTime: 300_000,
  });
}