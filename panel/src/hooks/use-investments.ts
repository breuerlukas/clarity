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