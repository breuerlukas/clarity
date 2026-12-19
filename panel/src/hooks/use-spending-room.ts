import { useTranslation } from "react-i18next";
import { useCashWallet } from "@/hooks/use-cash";
import { useConnections, useHistory, useRecurringPayments } from "@/hooks/use-finances";
import { useGoals } from "@/hooks/use-goals";
import { cashAccount, spendingRoom } from "@/lib/budget";
import { setAsideForGoals } from "@/lib/goals";

/**
 * The accounts everyday money lies on, cash included, and what of it is
 * free until the next salary. Both are `null` until everything they are
 * worked out from has loaded.
 */
export function useSpendingRoom() {
  const { t } = useTranslation();
  const connections = useConnections();
  const recurring = useRecurringPayments();
  const history = useHistory();
  const cash = useCashWallet();
  const goals = useGoals();
  const accounts = connections.data?.flatMap((connection) => connection.accounts);
  const everyday = accounts && cash.data ? [...accounts, cashAccount(cash.data, t("cash.title"))] : null;
  const room =
    everyday && recurring.data && history.data && goals.data
      ? spendingRoom(everyday, recurring.data, history.data, new Date(), setAsideForGoals(goals.data, everyday))
      : null;
  return { everyday, room };
}