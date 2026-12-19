import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router";
import type { DepotRange } from "@/lib/investments";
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

const RANGES: DepotRange[] = ["1d", "1w", "1m", "3m", "1y", "max"];

/**
 * The time range the depot's curves show. It lives in the address, so
 * every curve on the page follows it and a position's own page opens with
 * the range the depot was left in.
 */
export function useDepotRange(): [DepotRange, (range: DepotRange) => void] {
  const [params, setParams] = useSearchParams();
  const range = RANGES.find((entry) => entry === params.get("range")) ?? "1y";
  return [range, (next) => setParams({ range: next }, { replace: true })];
}